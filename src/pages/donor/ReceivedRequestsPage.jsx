import { useEffect, useState } from 'react';
import { Check, QrCode, X } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import QrScannerModal from '../../components/qr/QrScannerModal';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchDonorRequests, respondToRequest } from '../../services/requestService';
import { verifyQrAndCollect } from '../../services/pickupService';
import { formatDateTime } from '../../lib/formatters';

export default function ReceivedRequestsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [customQty, setCustomQty] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [verifyingQr, setVerifyingQr] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchDonorRequests(user.id);
      setRequests(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleRespond = async (req, action) => {
    setBusyId(req.id);
    try {
      const approveQty =
        action === 'approve'
          ? Number(customQty[req.id] ?? req.requested_quantity)
          : null;
      await respondToRequest({
        requestId: req.id,
        action,
        approvedQuantity: approveQty,
      });
      toast.success(
        action === 'approve'
          ? 'Request approved and quantity reserved safely.'
          : 'Request rejected.'
      );
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to process request');
    } finally {
      setBusyId(null);
    }
  };

  const handleQrVerify = async (token) => {
    setVerifyingQr(true);
    try {
      await verifyQrAndCollect(token);
      toast.success('QR verified and collection recorded!');
      setScannerOpen(false);
      await load();
    } catch (err) {
      toast.error(err.message || 'QR verification failed');
    } finally {
      setVerifyingQr(false);
    }
  };

  if (loading) return <SkeletonLoader variant="table" count={4} />;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#182B22]">Received Food Requests</h1>
          <p className="text-sm text-[#718078]">
            Review requests from NGOs and receivers, approve exact quantities, and verify handoffs.
          </p>
        </div>
        <Button icon={QrCode} size="sm" onClick={() => setScannerOpen(true)}>
          Scan Pickup QR
        </Button>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          title="No requests received yet"
          description="Requests submitted by receivers for your active donations will show here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="foodloop-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#182B22]">
                      {req.donation?.food_name}
                    </h3>
                    <StatusBadge status={req.status} />
                    {req.pickup && <StatusBadge status={req.pickup.pickup_status} />}
                  </div>
                  <p className="text-sm text-[#718078]">
                    Requested by{' '}
                    <strong className="text-[#182B22]">
                      {req.receiver?.organization_name || req.receiver?.full_name}
                    </strong>{' '}
                    ({req.receiver?.phone || req.receiver?.email})
                  </p>
                  <p className="text-xs text-[#718078]">
                    Requested: <strong>{req.requested_quantity}</strong> {req.donation?.unit}{' '}
                    {req.approved_quantity
                      ? `• Approved: ${req.approved_quantity} ${req.donation?.unit}`
                      : ''}
                    {' • '}
                    {formatDateTime(req.requested_at)}
                  </p>
                  {req.preferred_pickup_time && (
                    <p className="text-xs text-[#718078]">
                      Preferred pickup: {formatDateTime(req.preferred_pickup_time)}
                    </p>
                  )}
                  {req.notes && (
                    <p className="text-xs italic text-[#718078]">Note: &ldquo;{req.notes}&rdquo;</p>
                  )}
                </div>

                {req.status === 'Pending' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <label className="text-xs text-[#718078]">Approve qty:</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max={req.requested_quantity}
                        value={customQty[req.id] ?? req.requested_quantity}
                        onChange={(e) =>
                          setCustomQty((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="foodloop-input w-20 px-2.5 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <Button
                      size="sm"
                      icon={Check}
                      loading={busyId === req.id}
                      onClick={() => handleRespond(req, 'approve')}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      icon={X}
                      disabled={busyId === req.id}
                      onClick={() => handleRespond(req, 'reject')}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <QrScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onVerifyToken={handleQrVerify}
        busy={verifyingQr}
      />
    </PageTransition>
  );
}
