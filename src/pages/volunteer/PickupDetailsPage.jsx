import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Phone,
  QrCode,
  ShieldAlert,
} from 'lucide-react';
import DonationMap from '../../components/maps/DonationMap';
import QrScannerModal from '../../components/qr/QrScannerModal';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import {
  confirmDelivery,
  fetchPickupDetails,
  verifyQrAndCollect,
} from '../../services/pickupService';
import { formatDateTime } from '../../lib/formatters';

export default function PickupDetailsPage() {
  const { id } = useParams();
  const toast = useToast();

  const [pickup, setPickup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchPickupDetails(id);
      setPickup(data);
    } catch (err) {
      toast.error(err.message || 'Unable to load pickup details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleVerifyQr = async (token) => {
    setBusy(true);
    try {
      await verifyQrAndCollect(token, pickup.id);
      toast.success('QR code verified! Collection recorded.');
      setScannerOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message || 'QR verification failed');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelivery = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await confirmDelivery(pickup.id, deliveryNotes);
      toast.success('Delivery confirmed!');
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to confirm delivery');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <SkeletonLoader variant="dashboard" />;
  if (!pickup) return null;

  const don = pickup.request?.donation;
  const rec = pickup.request?.receiver;
  const timelineSteps = [
    { label: 'Task Assigned', done: true, time: pickup.created_at },
    {
      label: 'QR Verified & Collected',
      done: ['Picked Up', 'Delivered', 'Completed'].includes(pickup.pickup_status),
      time: pickup.collected_at,
    },
    {
      label: 'Delivered to Receiver',
      done: ['Delivered', 'Completed'].includes(pickup.pickup_status),
      time: pickup.delivered_at,
    },
  ];

  const navUrl =
    don?.latitude != null && don?.longitude != null
      ? `https://www.openstreetmap.org/directions?to=${don.latitude},${don.longitude}`
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(don?.pickup_address || '')}`;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/volunteer/assignments"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#718078] hover:text-[#16865B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assignments
        </Link>
        <StatusBadge status={pickup.pickup_status} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          <div className="foodloop-card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold text-[#182B22]">{don?.food_name}</h1>
                <p className="mt-1 text-sm text-[#718078]">
                  Approved Quantity:{' '}
                  <strong className="text-[#182B22]">
                    {pickup.request?.approved_quantity} {don?.unit}
                  </strong>{' '}
                  &bull; Scheduled: {formatDateTime(pickup.pickup_datetime)}
                </p>
              </div>
              <a
                href={navUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#16865B]/25 bg-[#E8F5EC] px-3.5 py-2 text-xs font-semibold text-[#105C40] hover:bg-[#d8eee0]"
              >
                Navigate
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Pickup Progress Timeline */}
            <div className="rounded-2xl bg-[#F7F9F6] border border-[#E4EAE5] p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#718078]">
                Delivery Timeline
              </p>
              <div className="space-y-3">
                {timelineSteps.map((step, idx) => (
                  <div key={step.label} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        step.done
                          ? 'bg-[#16865B] text-white'
                          : 'bg-[#E4EAE5] text-[#718078]'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div>
                      <p
                        className={`text-xs font-bold ${
                          step.done ? 'text-[#182B22]' : 'text-[#718078]'
                        }`}
                      >
                        {step.label}
                      </p>
                      {step.time && (
                        <p className="text-[11px] text-[#718078]">{formatDateTime(step.time)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F7F9F6] p-4 border border-[#E4EAE5] space-y-1.5 text-xs">
                <p className="font-bold text-[#182B22]">Pickup From (Donor)</p>
                <p className="font-semibold text-[#105C40]">
                  {don?.donor?.organization_name || don?.donor?.full_name}
                </p>
                <p className="flex items-start gap-1.5 text-[#718078]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#16865B]" />
                  {don?.pickup_address}
                </p>
                {don?.donor?.phone && (
                  <p className="flex items-center gap-1.5 text-[#718078]">
                    <Phone className="h-3.5 w-3.5 text-[#16865B]" />
                    {don.donor.phone}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-[#F7F9F6] p-4 border border-[#E4EAE5] space-y-1.5 text-xs">
                <p className="font-bold text-[#182B22]">Deliver To (Receiver)</p>
                <p className="font-semibold text-[#105C40]">
                  {rec?.organization_name || rec?.full_name}
                </p>
                <p className="flex items-start gap-1.5 text-[#718078]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#16865B]" />
                  {rec?.address || 'Coordinate directly with receiver'}
                </p>
                {rec?.phone && (
                  <p className="flex items-center gap-1.5 text-[#718078]">
                    <Phone className="h-3.5 w-3.5 text-[#16865B]" />
                    {rec.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#F2A65A]/45 bg-amber-50/75 p-3.5 text-xs text-amber-950 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-[#F2A65A]" />
                Handling &amp; Safety Info
              </p>
              <p>
                Storage: {don?.storage_conditions} &bull; Allergens: {don?.allergens || 'None'}
              </p>
              <p>Safe Pickup Deadline: {formatDateTime(don?.safe_pickup_deadline)}</p>
            </div>
          </div>

          {don?.latitude != null && don?.longitude != null && (
            <div className="foodloop-card p-5 space-y-2">
              <h2 className="text-sm font-bold text-[#182B22]">Pickup Location Map</h2>
              <DonationMap donations={[don]} heightClass="h-64" />
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-5">
          <div className="foodloop-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[#182B22]">Pickup Confirmation</h2>

            {['Scheduled', 'Volunteer Assigned'].includes(pickup.pickup_status) && (
              <div className="space-y-3">
                <p className="text-xs text-[#718078] leading-relaxed">
                  Upon arriving at the donor location, scan or enter the receiver/donor pickup QR
                  token to confirm collection.
                </p>
                <Button
                  icon={QrCode}
                  className="w-full py-3"
                  onClick={() => setScannerOpen(true)}
                >
                  Verify QR &amp; Mark Collected
                </Button>
              </div>
            )}

            {pickup.pickup_status === 'Picked Up' && (
              <form onSubmit={handleConfirmDelivery} className="space-y-3">
                <p className="text-xs text-[#105C40] font-semibold">
                  Collected at {formatDateTime(pickup.collected_at)}
                </p>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
                    Delivery Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="Handed over to kitchen coordinator..."
                    className="foodloop-input p-3 text-xs"
                  />
                </div>
                <Button
                  type="submit"
                  loading={busy}
                  icon={CheckCircle2}
                  className="w-full py-3"
                >
                  {busy ? 'Completing...' : 'Confirm Final Delivery'}
                </Button>
              </form>
            )}

            {['Delivered', 'Completed'].includes(pickup.pickup_status) && (
              <div className="rounded-xl bg-[#E8F5EC] p-4 text-xs text-[#105C40] space-y-1">
                <p className="font-bold">Delivery Completed</p>
                <p>Collected: {formatDateTime(pickup.collected_at)}</p>
                <p>Delivered: {formatDateTime(pickup.delivered_at)}</p>
                {pickup.delivery_notes && <p>Notes: {pickup.delivery_notes}</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      <QrScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onVerifyToken={handleVerifyQr}
        busy={busy}
      />
    </PageTransition>
  );
}
