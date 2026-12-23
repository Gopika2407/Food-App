import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Flag,
  MapPin,
  Minus,
  Plus,
  Send,
  ShieldAlert,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import DonationMap from '../../components/maps/DonationMap';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchDonationById, submitComplaint } from '../../services/foodService';
import { createFoodRequest } from '../../services/requestService';
import {
  formatDateTime,
  formatTimeRemaining,
  getAvailableQuantity,
  toLocalDateTimeInput,
} from '../../lib/formatters';

const FALLBACK_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1000&q=80';

export default function FoodDetailsPage() {
  const { id } = useParams();
  const { user, isSuspended } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [donation, setDonation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState('1');
  const [pickupTime, setPickupTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchDonationById(id);
        if (!active) return;
        setDonation(data);
        const avail = getAvailableQuantity(data);
        setQty(String(Math.min(5, Math.max(1, avail || 1))));
        setPickupTime(
          toLocalDateTimeInput(new Date(Date.now() + 45 * 60000).toISOString())
        );
      } catch (err) {
        toast.error(err.message || 'Unable to load food details');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, toast]);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!donation || isSuspended) return;

    const avail = getAvailableQuantity(donation);
    const numQty = Number(qty);
    if (numQty <= 0 || numQty > avail) {
      toast.error(`Please enter a quantity between 0.5 and ${avail} ${donation.unit}.`);
      return;
    }

    setSubmitting(true);
    try {
      await createFoodRequest({
        donationId: donation.id,
        requestedQuantity: numQty,
        preferredPickupTime: pickupTime ? new Date(pickupTime).toISOString() : null,
        notes,
      });
      toast.success('Food request sent! You will be notified when the donor responds.');
      navigate('/receiver/requests');
    } catch (err) {
      toast.error(err.message || 'Unable to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (reportText.trim().length < 10) {
      toast.error('Please describe the issue in at least 10 characters.');
      return;
    }
    setReporting(true);
    try {
      await submitComplaint({
        userId: user.id,
        donationId: donation.id,
        description: reportText.trim(),
      });
      toast.success('Report submitted to platform moderators.');
      setReportOpen(false);
      setReportText('');
    } catch (err) {
      toast.error(err.message || 'Unable to submit report');
    } finally {
      setReporting(false);
    }
  };

  if (loading) return <SkeletonLoader variant="dashboard" />;
  if (!donation) return null;

  const avail = getAvailableQuantity(donation);
  const countdown = formatTimeRemaining(donation.safe_pickup_deadline);
  const canRequest =
    !isSuspended &&
    !countdown.isExpired &&
    ['Available', 'Partially Reserved'].includes(donation.status) &&
    avail > 0;

  const stepQty = (delta) => {
    const next = Math.min(avail, Math.max(0.5, Number(qty || 1) + delta));
    setQty(String(Number(next.toFixed(1))));
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/receiver/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#718078] hover:text-[#16865B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Food
        </Link>
        <Button variant="danger" size="sm" icon={Flag} onClick={() => setReportOpen(true)}>
          Report Listing
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div className="foodloop-card overflow-hidden">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#E8F5EC]">
              <img
                src={donation.image_url || FALLBACK_FOOD_IMG}
                alt={donation.food_name}
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_FOOD_IMG;
                }}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <StatusBadge status={countdown.isExpired ? 'Expired' : donation.status} />
                {donation.category?.category_name && (
                  <span className="rounded-full bg-white/95 px-3 py-0.5 text-xs font-semibold text-[#182B22] shadow-xs">
                    {donation.category.category_name}
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#182B22]">
                  {donation.food_name}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#718078]">
                  <ShieldCheck className="h-4 w-4 text-[#16865B]" />
                  <span>
                    Donated by{' '}
                    <strong className="text-[#182B22]">
                      {donation.donor?.organization_name ||
                        donation.donor?.full_name ||
                        'Food Donor'}
                    </strong>
                  </span>
                  {donation.donor?.verification_status && (
                    <StatusBadge status={donation.donor.verification_status} />
                  )}
                </div>
              </div>

              {donation.description && (
                <p className="text-sm text-[#718078] leading-relaxed whitespace-pre-line">
                  {donation.description}
                </p>
              )}

              <div className="grid gap-3.5 sm:grid-cols-2 rounded-2xl bg-[#F7F9F6] p-4 border border-[#E4EAE5] text-xs">
                <div>
                  <p className="text-[#718078] flex items-center gap-1.5">
                    <Utensils className="h-3.5 w-3.5 text-[#16865B]" /> Available Quantity
                  </p>
                  <p className="mt-1 font-bold text-sm text-[#182B22]">
                    {avail} / {donation.quantity_total} {donation.unit}
                  </p>
                </div>
                <div>
                  <p className="text-[#718078] flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#16865B]" /> Safe Pickup Deadline
                  </p>
                  <p className="mt-1 font-semibold text-[#182B22]">
                    {formatDateTime(donation.safe_pickup_deadline)} ({countdown.text})
                  </p>
                </div>
                <div>
                  <p className="text-[#718078]">Storage Conditions</p>
                  <p className="mt-1 font-semibold text-[#182B22]">
                    {donation.storage_conditions}
                  </p>
                </div>
                <div>
                  <p className="text-[#718078] flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#F2A65A]" /> Allergens
                  </p>
                  <p className="mt-1 font-semibold text-[#182B22]">
                    {donation.allergens || 'None declared'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="foodloop-card p-6 space-y-3">
            <h2 className="text-base font-bold text-[#182B22] flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#16865B]" />
              Pickup Location
            </h2>
            <p className="text-xs text-[#718078]">{donation.pickup_address}</p>
            {donation.latitude != null && donation.longitude != null && (
              <DonationMap donations={[donation]} heightClass="h-64" />
            )}
          </div>
        </div>

        {/* Marketplace Request Panel */}
        <div className="lg:col-span-5">
          <div className="foodloop-card p-6 sticky top-24 space-y-5">
            <div className="border-b border-[#E4EAE5] pb-4">
              <h2 className="text-lg font-extrabold text-[#182B22]">Request This Food</h2>
              <p className="text-xs text-[#718078] mt-0.5">
                Reserve exact quantities before the safe pickup deadline.
              </p>
            </div>

            {!canRequest ? (
              <div className="rounded-xl border border-[#F2A65A]/45 bg-amber-50 p-4 text-xs text-amber-950">
                {countdown.isExpired
                  ? 'This donation has passed its safe pickup deadline and cannot be requested.'
                  : isSuspended
                  ? 'Your account is suspended from submitting requests.'
                  : 'This donation is no longer available for new requests.'}
              </div>
            ) : (
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
                    Select Quantity ({donation.unit}) *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepQty(-1)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] text-[#182B22] hover:bg-[#E8F5EC] cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max={avail}
                      required
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="foodloop-input py-2.5 px-3 text-center text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => stepQty(1)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] text-[#182B22] hover:bg-[#E8F5EC] cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#718078]">
                    Maximum available right now: <strong>{avail} {donation.unit}</strong>
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
                    Preferred Pickup Time
                  </label>
                  <input
                    type="datetime-local"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="foodloop-input px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
                    Notes for Donor / Volunteer
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Need volunteer delivery or self-pickup with insulated containers..."
                    className="foodloop-input p-3.5 text-sm"
                  />
                </div>

                <Button
                  type="submit"
                  loading={submitting}
                  icon={Send}
                  className="w-full py-3"
                >
                  {submitting ? 'Submitting Request...' : 'Request Food'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Food Safety or Listing Issue"
        subtitle="Platform administrators review safety reports promptly."
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <textarea
            rows={4}
            required
            value={reportText}
            onChange={(e) => setReportText(e.target.value)}
            placeholder="Describe why this listing appears unsafe, expired, or inaccurate..."
            className="foodloop-input p-3.5 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="dangerSolid" size="sm" loading={reporting}>
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
