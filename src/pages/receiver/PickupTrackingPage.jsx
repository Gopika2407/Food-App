import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Truck } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import QrTicket from '../../components/qr/QrTicket';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchReceiverRequests, schedulePickupTime } from '../../services/requestService';
import { confirmDelivery } from '../../services/pickupService';
import { formatDateTime, toLocalDateTimeInput } from '../../lib/formatters';

export default function PickupTrackingPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scheduleInputs, setScheduleInputs] = useState({});
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchReceiverRequests(user.id);
      const withPickups = data.filter((r) => r.pickup && r.status === 'Approved');
      setRequests(withPickups);
      const times = {};
      withPickups.forEach((r) => {
        times[r.pickup.id] = toLocalDateTimeInput(r.pickup.pickup_datetime);
      });
      setScheduleInputs(times);
    } catch (err) {
      toast.error(err.message || 'Unable to load pickup tracking');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleUpdateTime = async (pickupId) => {
    const val = scheduleInputs[pickupId];
    if (!val) return;
    setBusyId(pickupId);
    try {
      await schedulePickupTime(pickupId, new Date(val).toISOString());
      toast.success('Pickup time updated.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to update pickup time');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReceived = async (pickupId) => {
    setBusyId(pickupId);
    try {
      await confirmDelivery(pickupId, 'Confirmed by receiver');
      toast.success('Delivery confirmed! Thank you for sharing with FoodLoop.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to confirm delivery');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <SkeletonLoader variant="table" count={4} />;

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">
          Pickup Tracking &amp; QR Verification
        </h1>
        <p className="text-sm text-[#718078]">
          Schedule pickup times, track volunteer progress, and present your verification QR code.
        </p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No active approved pickups"
          description="Once a donor approves your request, your live pickup tracker and QR ticket appear here."
        />
      ) : (
        <div className="space-y-6">
          {requests.map((req) => {
            const p = req.pickup;
            const steps = ['Scheduled', 'Volunteer Assigned', 'Picked Up', 'Completed'];
            const currentIdx = steps.indexOf(p.pickup_status);

            return (
              <div key={req.id} className="foodloop-card p-6 grid gap-6 lg:grid-cols-5">
                <div className="lg:col-span-3 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#182B22]">
                      {req.donation?.food_name} ({req.approved_quantity} {req.donation?.unit})
                    </h2>
                    <StatusBadge status={p.pickup_status} />
                  </div>

                  {/* Stepper */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {steps.map((step, idx) => {
                      const reached = currentIdx >= idx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-2 rounded-full transition-colors ${
                              reached ? 'bg-[#16865B]' : 'bg-[#E4EAE5]'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-semibold ${
                              reached ? 'text-[#105C40]' : 'text-[#718078]'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-[#F7F9F6] p-4 border border-[#E4EAE5] text-xs space-y-1.5 text-[#718078]">
                    <p>
                      <strong className="text-[#182B22]">Pickup Address:</strong>{' '}
                      {req.donation?.pickup_address}
                    </p>
                    <p>
                      <strong className="text-[#182B22]">Scheduled Pickup:</strong>{' '}
                      {formatDateTime(p.pickup_datetime)}
                    </p>
                    <p>
                      <strong className="text-[#182B22]">Assigned Volunteer:</strong>{' '}
                      {p.volunteer
                        ? `${p.volunteer.full_name} (${p.volunteer.phone || 'No phone'})`
                        : 'Waiting for volunteer or self-pickup'}
                    </p>
                  </div>

                  {['Scheduled', 'Volunteer Assigned'].includes(p.pickup_status) && (
                    <div className="flex flex-wrap items-end gap-3 pt-1">
                      <div className="flex-1 min-w-[200px]">
                        <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-[#182B22]">
                          <Calendar className="h-3.5 w-3.5 text-[#16865B]" />
                          Update Pickup Time
                        </label>
                        <input
                          type="datetime-local"
                          value={scheduleInputs[p.id] || ''}
                          onChange={(e) =>
                            setScheduleInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="foodloop-input px-3 py-2 text-xs"
                        />
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={busyId === p.id}
                        onClick={() => handleUpdateTime(p.id)}
                      >
                        Save Time
                      </Button>
                    </div>
                  )}

                  {p.pickup_status === 'Picked Up' && (
                    <Button
                      icon={CheckCircle2}
                      size="sm"
                      loading={busyId === p.id}
                      onClick={() => handleConfirmReceived(p.id)}
                    >
                      Confirm Food Received
                    </Button>
                  )}
                </div>

                <div className="lg:col-span-2 flex items-center justify-center">
                  <QrTicket token={p.qr_token} status={p.pickup_status} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}
