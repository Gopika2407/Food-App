import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Clock, MapPin, Navigation, Save, ShieldCheck, Sparkles, Utensils } from 'lucide-react';
import DonationMap from '../../components/maps/DonationMap';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import ImageUploader from '../../components/ui/ImageUploader';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  analyzeFoodImageWithAI,
  createDonation,
  fetchCategories,
  fetchDonationById,
  updateDonation,
  uploadDonationImage,
} from '../../services/foodService';
import { toLocalDateTimeInput, validateImageFile } from '../../lib/formatters';

export default function AddDonationPage() {
  const { id: editId } = useParams();
  const isEditing = Boolean(editId);

  const { user, profile, isSuspended } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiNotice, setAiNotice] = useState('');
  const [validationError, setValidationError] = useState('');

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [form, setForm] = useState(() => ({
    food_name: '',
    category_id: '',
    description: '',
    quantity_total: '',
    unit: 'servings',
    preparation_time: toLocalDateTimeInput(new Date().toISOString()),
    safe_pickup_deadline: toLocalDateTimeInput(
      new Date(Date.now() + 6 * 3600 * 1000).toISOString()
    ),
    storage_conditions: 'Refrigerated (0–4°C)',
    allergens: 'None declared',
    pickup_address: profile?.address || '',
    pickup_timings: 'Flexible within safe pickup window',
    latitude: profile?.latitude ?? null,
    longitude: profile?.longitude ?? null,
    image_url: '',
  }));

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const cats = await fetchCategories();
        if (!active) return;
        setCategories(cats);

        if (isEditing) {
          const existing = await fetchDonationById(editId);
          if (!active) return;
          if (existing.donor_id !== user?.id) {
            toast.error('You can only edit your own donations.');
            navigate('/donor/donations');
            return;
          }
          setForm({
            food_name: existing.food_name || '',
            category_id: existing.category_id || '',
            description: existing.description || '',
            quantity_total: String(existing.quantity_total || ''),
            unit: existing.unit || 'servings',
            preparation_time: toLocalDateTimeInput(existing.preparation_time),
            safe_pickup_deadline: toLocalDateTimeInput(existing.safe_pickup_deadline),
            storage_conditions: existing.storage_conditions || 'Room Temperature',
            allergens: existing.allergens || 'None declared',
            pickup_address: existing.pickup_address || '',
            pickup_timings: 'Flexible within safe pickup window',
            latitude: existing.latitude ?? null,
            longitude: existing.longitude ?? null,
            image_url: existing.image_url || '',
          });
          setImagePreview(existing.image_url || '');
        } else if (cats.length > 0) {
          setForm((prev) => ({
            ...prev,
            category_id: prev.category_id || cats[0].id,
            pickup_address: prev.pickup_address || profile?.address || '',
          }));
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load donation form');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [editId, isEditing, user?.id, profile, toast, navigate]);

  const handleImageSelect = (file) => {
    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast.error(validation.error);
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setAiNotice('');
  };

  const handleAiAnalyze = async () => {
    if (!imageFile) {
      toast.warning('Please upload a food image first to use AI suggestions.');
      return;
    }
    setAiAnalyzing(true);
    try {
      const suggestion = await analyzeFoodImageWithAI(imageFile);
      const matchedCat = categories.find(
        (c) =>
          c.category_name.toLowerCase() === String(suggestion.category_name || '').toLowerCase()
      );
      setForm((prev) => ({
        ...prev,
        food_name: suggestion.food_name || prev.food_name,
        category_id: matchedCat?.id || prev.category_id,
        unit: suggestion.suggested_unit || prev.unit,
        allergens: suggestion.possible_allergens || prev.allergens,
      }));
      setAiNotice(
        suggestion.safety_notice ||
          'AI suggestions applied. Verify food name, allergens, and enter your own safe pickup deadline.'
      );
      toast.success('AI food suggestions applied — please verify all details.');
    } catch (err) {
      toast.error(err.message || 'AI recognition is unavailable right now.');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        toast.success('Pickup coordinates pinned from GPS.');
      },
      () => toast.error('Location permission denied. Click directly on the map to pin.')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (isSuspended) {
      toast.error('Suspended accounts cannot publish or edit donations.');
      return;
    }

    const prepDate = new Date(form.preparation_time);
    const deadlineDate = new Date(form.safe_pickup_deadline);
    if (deadlineDate <= prepDate) {
      setValidationError('Safe pickup deadline must be later than preparation time.');
      return;
    }
    if (!isEditing && deadlineDate <= new Date()) {
      setValidationError('Safe pickup deadline must be in the future.');
      return;
    }
    if (Number(form.quantity_total) <= 0) {
      setValidationError('Quantity must be greater than zero.');
      return;
    }

    setSubmitting(true);
    setUploadProgress(25);
    try {
      let uploadedUrl = form.image_url;
      if (imageFile) {
        setUploadProgress(60);
        uploadedUrl = await uploadDonationImage(imageFile, user.id);
        setUploadProgress(95);
      }

      const fullDescription =
        !isEditing && form.pickup_timings && !form.description.includes(form.pickup_timings)
          ? `${form.description.trim()}${
              form.description.trim() ? '\n\n' : ''
            }Pickup Timings: ${form.pickup_timings.trim()}`
          : form.description.trim();

      const payload = {
        food_name: form.food_name.trim(),
        category_id: form.category_id || null,
        description: fullDescription,
        quantity_total: Number(form.quantity_total),
        unit: form.unit.trim(),
        image_url: uploadedUrl || null,
        preparation_time: prepDate.toISOString(),
        safe_pickup_deadline: deadlineDate.toISOString(),
        storage_conditions: form.storage_conditions,
        allergens: form.allergens.trim() || 'None declared',
        pickup_address: form.pickup_address.trim(),
        latitude: form.latitude,
        longitude: form.longitude,
      };

      if (isEditing) {
        await updateDonation(editId, payload);
        toast.success('Donation updated successfully!');
        navigate(`/donor/donations/${editId}`);
      } else {
        const created = await createDonation({ ...payload, donor_id: user.id });
        toast.success('Food donation published and live for receivers!');
        navigate(`/donor/donations/${created.id}`);
      }
    } catch (err) {
      setValidationError(err.message || 'Unable to save donation.');
      toast.error(err.message || 'Unable to save donation.');
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  if (loading) return <SkeletonLoader variant="table" count={5} />;

  return (
    <PageTransition className="max-w-4xl space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
          {isEditing ? 'Update Listing' : 'New Food Listing'}
        </span>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
          {isEditing ? 'Edit Food Donation' : 'Publish Surplus Food Donation'}
        </h1>
        <p className="mt-1 text-sm text-[#718078]">
          Complete the three sections below so receivers and volunteers have clear, safe pickup
          details.
        </p>
      </div>

      {validationError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {validationError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Food Information */}
        <section className="foodloop-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EAE5] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8F5EC] text-xs font-extrabold text-[#105C40]">
                1
              </span>
              <div>
                <h2 className="text-base font-bold text-[#182B22]">Food Information</h2>
                <p className="text-xs text-[#718078]">Name, category, description, and photo</p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={Sparkles}
              loading={aiAnalyzing}
              disabled={!imageFile || aiAnalyzing}
              onClick={handleAiAnalyze}
            >
              {aiAnalyzing ? 'Detecting...' : 'AI Suggest Name & Category'}
            </Button>
          </div>

          {aiNotice && (
            <div className="rounded-xl border border-[#F2A65A]/45 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
              {aiNotice}
            </div>
          )}

          <ImageUploader
            file={imageFile}
            previewUrl={imagePreview}
            onSelectFile={handleImageSelect}
            onClear={() => {
              setImageFile(null);
              setImagePreview('');
              setForm((p) => ({ ...p, image_url: '' }));
            }}
            uploading={submitting && Boolean(imageFile)}
            uploadProgress={uploadProgress}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Food Name *"
              icon={Utensils}
              required
              value={form.food_name}
              onChange={(e) => setForm((p) => ({ ...p, food_name: e.target.value }))}
              placeholder="e.g., Vegetable Biryani Trays"
            />

            <Select
              label="Category *"
              required
              value={form.category_id}
              onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.category_name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Packaging details, dietary notes (vegetarian/vegan), serving guidance..."
              className="foodloop-input p-3.5 text-sm"
            />
          </div>
        </section>

        {/* Section 2: Quantity and Safety */}
        <section className="foodloop-card p-6 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[#E4EAE5] pb-4">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8F5EC] text-xs font-extrabold text-[#105C40]">
              2
            </span>
            <div>
              <h2 className="text-base font-bold text-[#182B22]">Quantity &amp; Food Safety</h2>
              <p className="text-xs text-[#718078]">
                Accurate counts, storage temperature, allergens, and safe pickup deadline
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Quantity *"
              type="number"
              step="0.5"
              min="0.5"
              required
              value={form.quantity_total}
              onChange={(e) => setForm((p) => ({ ...p, quantity_total: e.target.value }))}
              placeholder="e.g., 40"
            />

            <Select
              label="Unit *"
              value={form.unit}
              onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
            >
              <option value="servings">servings</option>
              <option value="meals">meals</option>
              <option value="kg">kg</option>
              <option value="boxes">boxes</option>
              <option value="loaves">loaves</option>
              <option value="packs">packs</option>
            </Select>

            <Input
              label="Preparation Time *"
              type="datetime-local"
              icon={Clock}
              required
              value={form.preparation_time}
              onChange={(e) => setForm((p) => ({ ...p, preparation_time: e.target.value }))}
            />

            <Input
              label="Safe Pickup Deadline *"
              type="datetime-local"
              icon={Clock}
              required
              value={form.safe_pickup_deadline}
              onChange={(e) => setForm((p) => ({ ...p, safe_pickup_deadline: e.target.value }))}
            />

            <Select
              label="Storage Conditions *"
              icon={ShieldCheck}
              value={form.storage_conditions}
              onChange={(e) => setForm((p) => ({ ...p, storage_conditions: e.target.value }))}
            >
              <option value="Hot-held (above 60°C)">Hot-held (above 60°C)</option>
              <option value="Refrigerated (0–4°C)">Refrigerated (0–4°C)</option>
              <option value="Frozen (-18°C)">Frozen (-18°C)</option>
              <option value="Room Temperature">Room Temperature (Dry / Sealed)</option>
            </Select>

            <Input
              label="Allergen Information"
              value={form.allergens}
              onChange={(e) => setForm((p) => ({ ...p, allergens: e.target.value }))}
              placeholder="e.g., Nuts, Dairy, Gluten, or None declared"
            />
          </div>
        </section>

        {/* Section 3: Pickup Information */}
        <section className="foodloop-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4EAE5] pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E8F5EC] text-xs font-extrabold text-[#105C40]">
                3
              </span>
              <div>
                <h2 className="text-base font-bold text-[#182B22]">Pickup Information</h2>
                <p className="text-xs text-[#718078]">
                  Street address, available timings, and map pin
                </p>
              </div>
            </div>

            <Button variant="secondary" size="sm" icon={Navigation} onClick={handleUseGps}>
              Use Current GPS
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Pickup Address *"
              icon={MapPin}
              required
              value={form.pickup_address}
              onChange={(e) => setForm((p) => ({ ...p, pickup_address: e.target.value }))}
              placeholder="Building, Street, Landmark, City"
            />

            <Input
              label="Available Pickup Timings"
              icon={Clock}
              value={form.pickup_timings}
              onChange={(e) => setForm((p) => ({ ...p, pickup_timings: e.target.value }))}
              placeholder="e.g., Today 5:00 PM – 8:30 PM, Side Kitchen Gate"
            />
          </div>

          <p className="text-xs text-[#718078]">
            Click anywhere on the map to pin the exact pickup location for receivers and volunteers.
          </p>

          <DonationMap
            pickerMode
            selectedCoords={
              form.latitude != null && form.longitude != null
                ? { lat: form.latitude, lng: form.longitude }
                : null
            }
            onSelectCoords={({ lat, lng }) =>
              setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
            }
            heightClass="h-72"
          />

          {form.latitude != null && form.longitude != null && (
            <p className="text-xs font-semibold text-[#105C40]">
              Pinned coordinates: {form.latitude}, {form.longitude}
            </p>
          )}
        </section>

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={() => navigate('/donor/donations')}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={isSuspended}
            icon={Save}
            size="lg"
          >
            {submitting
              ? 'Saving Donation...'
              : isEditing
              ? 'Save Changes'
              : 'Publish Donation'}
          </Button>
        </div>
      </form>
    </PageTransition>
  );
}
