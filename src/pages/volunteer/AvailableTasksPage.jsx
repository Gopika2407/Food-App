import { useEffect, useState } from 'react';
import { Clock, MapPin, Navigation, Truck } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { acceptPickupTask, fetchAvailablePickupTasks } from '../../services/pickupService';
import { calculateDistanceKm, formatDateTime } from '../../lib/formatters';

export default function AvailableTasksPage() {
  const { isSuspended } = useAuth();
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claimingId, setClaimingId] = useState(null);
  const [userLocation, setUserLocation] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAvailablePickupTasks();
      setTasks(data);
    } catch (err) {
      toast.error(err.message || 'Unable to load pickup tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUseLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        toast.success('Sorted tasks by nearest pickup distance');
      },
      () => toast.error('Unable to read GPS location')
    );
  };

  const handleAccept = async (pickupId) => {
    if (isSuspended) {
      toast.error('Suspended volunteers cannot accept pickup tasks.');
      return;
    }
    setClaimingId(pickupId);
    try {
      await acceptPickupTask(pickupId);
      toast.success('Task accepted! Added to My Assignments.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to accept task');
    } finally {
      setClaimingId(null);
    }
  };

  if (loading) return <SkeletonLoader variant="cards" count={4} />;

  const enriched = tasks
    .map((t) => ({
      ...t,
      distanceKm: userLocation
        ? calculateDistanceKm(
            userLocation.lat,
            userLocation.lng,
            t.request?.donation?.latitude,
            t.request?.donation?.longitude
          )
        : null,
    }))
    .sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) return a.distanceKm - b.distanceKm;
      return new Date(a.pickup_datetime || 0) - new Date(b.pickup_datetime || 0);
    });

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#182B22]">Available Pickup Tasks</h1>
          <p className="text-sm text-[#718078]">
            Approved donations awaiting volunteer pickup and delivery.
          </p>
        </div>
        <Button variant="secondary" size="sm" icon={Navigation} onClick={handleUseLocation}>
          Sort by Distance
        </Button>
      </div>

      {enriched.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No unassigned tasks right now"
          description="Check back soon — new tasks appear immediately when donors approve food requests."
        />
      ) : (
        <StaggerGrid className="grid gap-4 md:grid-cols-2">
          {enriched.map((task) => {
            const don = task.request?.donation;
            return (
              <StaggerItem key={task.id}>
                <div className="foodloop-card foodloop-card-hover p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-bold text-[#182B22]">{don?.food_name}</h3>
                      <StatusBadge status={task.pickup_status} />
                    </div>
                    <p className="text-xs text-[#718078]">
                      Quantity: <strong className="text-[#182B22]">{task.request?.approved_quantity}</strong>{' '}
                      {don?.unit}
                      {task.distanceKm !== null && ` • ${task.distanceKm} km away`}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-[#718078]">
                      <MapPin className="h-3.5 w-3.5 text-[#16865B] shrink-0" />
                      {don?.pickup_address}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-[#718078]">
                      <Clock className="h-3.5 w-3.5 text-[#16865B] shrink-0" />
                      Pickup: {formatDateTime(task.pickup_datetime)} &bull; Deadline:{' '}
                      {formatDateTime(don?.safe_pickup_deadline)}
                    </p>
                  </div>

                  <Button
                    loading={claimingId === task.id}
                    disabled={isSuspended}
                    onClick={() => handleAccept(task.id)}
                    className="w-full"
                    size="sm"
                  >
                    {claimingId === task.id ? 'Accepting...' : 'Accept Delivery Task'}
                  </Button>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}
    </PageTransition>
  );
}
