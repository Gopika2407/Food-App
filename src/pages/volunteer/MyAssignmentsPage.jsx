import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, QrCode } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import QrScannerModal from '../../components/qr/QrScannerModal';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  confirmDelivery,
  fetchVolunteerPickups,
  verifyQrAndCollect,
} from '../../services/pickupService';
import { formatDateTime } from '../../lib/formatters';

export default function MyAssignmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scannerTarget, setScannerTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchVolunteerPickups(user.id);
      setPickups(
        data.filter((p) => ['Volunteer Assigned', 'Picked Up'].includes(p.pickup_status))
      );
    } catch (err) {
      toast.error(err.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleVerifyQr = async (token) => {
    setBusy(true);
    try {
      await verifyQrAndCollect(token, scannerTarget?.id || null);
      toast.success('QR verified! Food marked as Picked Up.');
      setScannerTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'QR verification failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeliver = async (pickupId) => {
    setBusy(true);
    try {
      await confirmDelivery(pickupId, 'Delivered by assigned volunteer');
      toast.success('Delivery confirmed and completed!');
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to confirm delivery');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <SkeletonLoader variant="table" count={4} />;

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">My Assigned Pickups</h1>
        <p className="text-sm text-[#718078]">
          Coordinate with donors and receivers, verify collection with QR, and confirm delivery.
        </p>
      </div>

      {pickups.length === 0 ? (
        <EmptyState
          title="No active assignments"
          description="Accept a task from Available Tasks to get started."
          action={
            <Link
              to="/volunteer/tasks"
              className="rounded-xl bg-[#16865B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#105C40]"
            >
              Find Tasks
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {pickups.map((p) => {
            const don = p.request?.donation;
            const rec = p.request?.receiver;
            return (
              <div key={p.id} className="foodloop-card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#182B22]">{don?.food_name}</h3>
                      <StatusBadge status={p.pickup_status} />
                    </div>
                    <p className="text-xs text-[#718078]">
                      Quantity: <strong>{p.request?.approved_quantity}</strong> {don?.unit} &bull;
                      Pickup Window: {formatDateTime(p.pickup_datetime)}
                    </p>
                    <p className="text-xs text-[#718078]">
                      <strong className="text-[#182B22]">Donor Pickup:</strong>{' '}
                      {don?.donor?.organization_name || don?.donor?.full_name} —{' '}
                      {don?.pickup_address} ({don?.donor?.phone || 'No phone'})
                    </p>
                    <p className="text-xs text-[#718078]">
                      <strong className="text-[#182B22]">Deliver To:</strong>{' '}
                      {rec?.organization_name || rec?.full_name} —{' '}
                      {rec?.address || 'See pickup details'} ({rec?.phone || 'No phone'})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/volunteer/pickups/${p.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] px-3 py-2 text-xs font-semibold text-[#182B22] hover:bg-[#E8F5EC]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Link>

                    {p.pickup_status === 'Volunteer Assigned' && (
                      <Button
                        size="sm"
                        icon={QrCode}
                        onClick={() => setScannerTarget(p)}
                      >
                        Verify QR &amp; Collect
                      </Button>
                    )}

                    {p.pickup_status === 'Picked Up' && (
                      <Button
                        size="sm"
                        icon={CheckCircle2}
                        loading={busy}
                        onClick={() => handleDeliver(p.id)}
                      >
                        Confirm Delivery
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <QrScannerModal
        isOpen={Boolean(scannerTarget)}
        onClose={() => setScannerTarget(null)}
        onVerifyToken={handleVerifyQr}
        busy={busy}
      />
    </PageTransition>
  );
}
