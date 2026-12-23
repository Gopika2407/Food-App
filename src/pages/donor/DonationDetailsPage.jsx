import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, MapPin, QrCode, ShieldAlert, X } from 'lucide-react';
import DonationMap from '../../components/maps/DonationMap';
import QrScannerModal from '../../components/qr/QrScannerModal';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchDonationById } from '../../services/foodService';
import { fetchDonorRequests, respondToRequest } from '../../services/requestService';
import { verifyQrAndCollect } from '../../services/pickupService';
import { formatDateTime, formatTimeRemaining, getAvailableQuantity } from '../../lib/formatters';

export default function DonationDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const [donation, setDonation] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [verifyingQr, setVerifyingQr] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [don, allReqs] = await Promise.all([
        fetchDonationById(id),
        user ? fetchDonorRequests(user.id) : Promise.resolve([]),
      ]);
      setDonation(don);
      setRequests(allReqs.filter((r) => r.donation_id === id));
    } catch (err) {
      toast.error(err.message || 'Unable to load donation details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?.id]);

  const handleDecision = async (req, action) => {
    setProcessingId(req.id);
    try {
      await respondToRequest({
        requestId: req.id,
        action,
        approvedQuantity: action === 'approve' ? req.requested_quantity : null,
      });
      toast.success(
        action === 'approve' ? 'Request approved & quantity reserved!' : 'Request declined.'
      );
      await load();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    } finally {
      setProcessingId(null);
    }
  };

  const handleVerifyQr = async (token) => {
    setVerifyingQr(true);
    try {
      await verifyQrAndCollect(token);
      toast.success('QR verified! Food collection recorded.');
      setScannerOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message || 'QR verification failed');
    } finally {
      setVerifyingQr(false);
    }
  };

  if (loading) return <SkeletonLoader variant="dashboard" />;
  if (!donation) return null;

  const avail = getAvailableQuantity(donation);
  const countdown = formatTimeRemaining(donation.safe_pickup_deadline);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/donor/donations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#718078] hover:text-[#16865B]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Donations
        </Link>
        <Button icon={QrCode} size="sm" onClick={() => setScannerOpen(true)}>
          Verify Handoff QR
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 foodloop-card overflow-hidden">
          <img
            src={
              donation.image_url ||
              'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80'
            }
            alt={donation.food_name}
            className="aspect-[16/9] w-full object-cover bg-[#E8F5EC]"
          />
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-extrabold text-[#182B22]">{donation.food_name}</h1>
              <StatusBadge status={donation.status} />
            </div>

            {donation.description && (
              <p className="text-sm text-[#718078] leading-relaxed whitespace-pre-line">
                {donation.description}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-2 rounded-2xl bg-[#F7F9F6] p-4 border border-[#E4EAE5] text-xs">
              <div>
                <p className="text-[#718078]">Available / Total</p>
                <p className="mt-0.5 font-bold text-[#182B22]">
                  {avail} / {donation.quantity_total} {donation.unit}
                </p>
              </div>
              <div>
                <p className="text-[#718078]">Reserved / Collected</p>
                <p className="mt-0.5 font-bold text-[#182B22]">
                  {donation.quantity_reserved} reserved &bull; {donation.quantity_collected} collected
                </p>
              </div>
              <div>
                <p className="text-[#718078]">Prepared At</p>
                <p className="mt-0.5 font-semibold text-[#182B22]">
                  {formatDateTime(donation.preparation_time)}
                </p>
              </div>
              <div>
                <p className="text-[#718078] flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-[#16865B]" /> Safe Pickup Deadline
                </p>
                <p className="mt-0.5 font-semibold text-[#182B22]">
                  {formatDateTime(donation.safe_pickup_deadline)} ({countdown.text})
                </p>
              </div>
              <div>
                <p className="text-[#718078]">Storage Conditions</p>
                <p className="mt-0.5 font-semibold text-[#182B22]">{donation.storage_conditions}</p>
              </div>
              <div>
                <p className="text-[#718078] flex items-center gap-1">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#F2A65A]" /> Allergens
                </p>
                <p className="mt-0.5 font-semibold text-[#182B22]">
                  {donation.allergens || 'None declared'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="foodloop-card p-5 space-y-3">
            <h2 className="text-base font-bold text-[#182B22] flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#16865B]" />
              Pickup Location
            </h2>
            <p className="text-xs text-[#718078]">{donation.pickup_address}</p>
            {donation.latitude != null && donation.longitude != null ? (
              <DonationMap donations={[donation]} heightClass="h-56" />
            ) : (
              <p className="rounded-xl bg-[#F7F9F6] p-4 text-xs text-[#718078]">
                No GPS coordinates pinned for this listing.
              </p>
            )}
          </div>

          <div className="foodloop-card p-5 space-y-3">
            <h2 className="text-base font-bold text-[#182B22]">Requests ({requests.length})</h2>
            {requests.length === 0 ? (
              <p className="text-xs text-[#718078]">No receiver requests yet.</p>
            ) : (
              <div className="space-y-3">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#182B22]">
                        {req.receiver?.organization_name || req.receiver?.full_name}
                      </p>
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="text-xs text-[#718078]">
                      Requested: <strong>{req.requested_quantity}</strong> {donation.unit}
                    </p>
                    {req.notes && <p className="text-xs text-[#718078]">Note: {req.notes}</p>}

                    {req.status === 'Pending' && (
                      <div className="flex gap-2 pt-1">
                        <Button
                          size="sm"
                          icon={Check}
                          className="flex-1"
                          loading={processingId === req.id}
                          onClick={() => handleDecision(req, 'approve')}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          icon={X}
                          className="flex-1"
                          disabled={processingId === req.id}
                          onClick={() => handleDecision(req, 'reject')}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                    {req.pickup && (
                      <p className="text-[11px] font-semibold text-[#105C40]">
                        Pickup Status: {req.pickup.pickup_status}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <QrScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onVerifyToken={handleVerifyQr}
        busy={verifyingQr}
      />
    </PageTransition>
  );
}
