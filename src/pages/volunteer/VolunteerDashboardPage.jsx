import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Compass, PackageCheck, Truck } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import EmptyState from '../../components/ui/EmptyState';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchAvailablePickupTasks,
  fetchVolunteerPickups,
} from '../../services/pickupService';
import { formatDateTime } from '../../lib/formatters';

export default function VolunteerDashboardPage() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [availableTasks, setAvailableTasks] = useState([]);
  const [myPickups, setMyPickups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        const [avail, mine] = await Promise.all([
          fetchAvailablePickupTasks(),
          fetchVolunteerPickups(user.id),
        ]);
        if (!active) return;
        setAvailableTasks(avail);
        setMyPickups(mine);
      } catch (err) {
        toast.error(err.message || 'Failed to load volunteer dashboard');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, toast]);

  const stats = useMemo(() => {
    const activeAssigned = myPickups.filter((p) =>
      ['Volunteer Assigned', 'Picked Up'].includes(p.pickup_status)
    ).length;
    const completed = myPickups.filter((p) =>
      ['Delivered', 'Completed'].includes(p.pickup_status)
    ).length;
    const unitsDelivered = myPickups
      .filter((p) => ['Delivered', 'Completed'].includes(p.pickup_status))
      .reduce((sum, p) => sum + Number(p.request?.approved_quantity || 0), 0);

    return {
      openTasks: availableTasks.length,
      activeAssigned,
      completed,
      unitsDelivered,
    };
  }, [availableTasks, myPickups]);

  // Group scheduled/active pickups by calendar date
  const calendarGroups = useMemo(() => {
    const active = myPickups
      .filter((p) => ['Volunteer Assigned', 'Picked Up'].includes(p.pickup_status))
      .sort((a, b) => new Date(a.pickup_datetime || 0) - new Date(b.pickup_datetime || 0));

    const groups = {};
    active.forEach((p) => {
      const dateObj = p.pickup_datetime ? new Date(p.pickup_datetime) : new Date(p.created_at);
      const dayKey = dateObj.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      if (!groups[dayKey]) groups[dayKey] = [];
      groups[dayKey].push(p);
    });
    return Object.entries(groups);
  }, [myPickups]);

  if (loading) return <SkeletonLoader variant="dashboard" />;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
            Volunteer Dispatch
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
            Welcome, {profile?.full_name || 'Volunteer'}
          </h1>
          <p className="mt-1 text-sm text-[#718078]">
            Accept nearby food rescue pickups, verify collections via QR, and complete deliveries.
          </p>
        </div>
        <Link
          to="/volunteer/tasks"
          className="inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40] transition-colors"
        >
          <Compass className="h-4 w-4" />
          Browse Tasks ({stats.openTasks})
        </Link>
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatCard icon={Compass} label="Available Pickup Tasks" value={stats.openTasks} />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={Truck}
            label="Assigned Tasks"
            value={stats.activeAssigned}
            accent="blue"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={CheckCircle2} label="Completed Tasks" value={stats.completed} />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={PackageCheck} label="Units Delivered" value={stats.unitsDelivered} />
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pickup Calendar */}
        <div className="lg:col-span-5 foodloop-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#182B22] flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#16865B]" />
                Pickup Calendar
              </h2>
              <p className="text-xs text-[#718078]">Your scheduled collection windows</p>
            </div>
          </div>

          {calendarGroups.length === 0 ? (
            <div className="rounded-xl bg-[#F7F9F6] border border-[#E4EAE5] p-6 text-center text-xs text-[#718078]">
              No scheduled pickups on your calendar yet. Claim a task to populate your schedule.
            </div>
          ) : (
            <div className="space-y-4">
              {calendarGroups.map(([dayLabel, items]) => (
                <div key={dayLabel} className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#105C40]">
                    {dayLabel}
                  </p>
                  {items.map((p) => (
                    <Link
                      key={p.id}
                      to={`/volunteer/pickups/${p.id}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-3 hover:border-[#16865B]/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#182B22]">
                          {p.request?.donation?.food_name}
                        </p>
                        <p className="text-[11px] text-[#718078] flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3 text-[#16865B]" />
                          {formatDateTime(p.pickup_datetime)}
                        </p>
                      </div>
                      <StatusBadge status={p.pickup_status} />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Assignments List */}
        <div className="lg:col-span-7 foodloop-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#182B22]">Assigned Tasks</h2>
              <p className="text-xs text-[#718078]">Active deliveries requiring pickup or drop-off</p>
            </div>
            <Link
              to="/volunteer/assignments"
              className="text-xs font-semibold text-[#16865B] hover:text-[#105C40]"
            >
              Manage All &rarr;
            </Link>
          </div>

          {myPickups.filter((p) => ['Volunteer Assigned', 'Picked Up'].includes(p.pickup_status))
            .length === 0 ? (
            <EmptyState
              title="No active deliveries right now"
              description="Visit Available Tasks to accept an approved food pickup near you."
            />
          ) : (
            <div className="space-y-3">
              {myPickups
                .filter((p) => ['Volunteer Assigned', 'Picked Up'].includes(p.pickup_status))
                .slice(0, 5)
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#182B22]">
                          {p.request?.donation?.food_name}
                        </p>
                        <StatusBadge status={p.pickup_status} />
                      </div>
                      <p className="mt-1 text-xs text-[#718078]">
                        {p.request?.donation?.pickup_address} &bull;{' '}
                        {formatDateTime(p.pickup_datetime)}
                      </p>
                    </div>
                    <Link
                      to={`/volunteer/pickups/${p.id}`}
                      className="rounded-xl bg-[#16865B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#105C40] transition-colors"
                    >
                      Open Pickup
                    </Link>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
