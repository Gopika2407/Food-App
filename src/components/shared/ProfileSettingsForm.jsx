import { useEffect, useState } from 'react';
import { MapPin, Navigation, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../ui/StatusBadge';
import Input from '../ui/Input';
import Button from '../ui/Button';
import DonationMap from '../maps/DonationMap';
import { PageTransition } from '../motion/MotionPrimitives';

export default function ProfileSettingsForm({ title = 'Profile Settings' }) {
  const { profile, updateProfile } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    organization_name: '',
    address: '',
    latitude: null,
    longitude: null,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        phone: profile.phone || '',
        organization_name: profile.organization_name || '',
        address: profile.address || '',
        latitude: profile.latitude ?? null,
        longitude: profile.longitude ?? null,
      });
    }
  }, [profile]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }));
        toast.success('GPS coordinates captured');
      },
      () => toast.error('Unable to read GPS location')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(form);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#182B22]">{title}</h1>
          <p className="text-sm text-[#718078]">
            Keep your contact information and location updated for smooth pickups.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#718078]">Verification:</span>
          <StatusBadge status={profile?.verification_status || 'pending'} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="foodloop-card p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full Name *"
            required
            value={form.full_name}
            onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
          />

          <Input
            label="Email"
            type="email"
            disabled
            value={profile?.email || ''}
            className="bg-[#F7F9F6] text-[#718078]"
          />

          <Input
            label="Phone"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
          />

          <Input
            label="Organization / Kitchen Name"
            value={form.organization_name}
            onChange={(e) => setForm((p) => ({ ...p, organization_name: e.target.value }))}
          />
        </div>

        <Input
          label="Address"
          value={form.address}
          onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
        />

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[#182B22] flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#16865B]" />
              Location Coordinates (click map to set)
            </label>
            <Button variant="secondary" size="sm" icon={Navigation} onClick={handleUseGps}>
              Use Current GPS
            </Button>
          </div>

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
            heightClass="h-64"
          />
          {form.latitude != null && form.longitude != null && (
            <p className="text-xs font-medium text-[#105C40]">
              Pinned coordinates: {form.latitude}, {form.longitude}
            </p>
          )}
        </div>

        <Button type="submit" loading={saving} icon={Save}>
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </form>
    </PageTransition>
  );
}
