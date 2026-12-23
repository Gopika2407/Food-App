import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Compass, PackageCheck, Truck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import EmptyState from '../../components/ui/EmptyState';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchReceiverRequests } from '../../services/requestService';
import { formatDateTime } from '../../lib/formatters';

export default function ReceiverDashboardPage() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        const data = await fetchReceiverRequests(user.id);
        if (active) setRequests(data);
      } catch (err) {
        toast.error(err.message || 'Failed to load receiver dashboard');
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
    const approved = requests.filter((r) => r.status === 'Approved').length;
    const completed = requests.filter((r) => r.status === 'Completed').length;
    const unitsReceived = requests
      .filter((r) => r.status === 'Completed')
      .reduce((sum, r) => sum + Number(r.approved_quantity || 0), 0);
    return {
      total: requests.length,
      approved,
      completed,
      unitsReceived,
    };
  }, [requests]);

  const chartData = useMemo(() => {
    const counts = {};
    requests.forEach((r) => {
      counts[r.status] = (counts[r.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [requests]);

  if (loading) return <SkeletonLoader variant="dashboard" />;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
            Receiver Overview
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
            Welcome, {profile?.organization_name || profile?.full_name || 'Receiver'}
          </h1>
          <p className="mt-1 text-sm text-[#718078]">
            Discover nearby surplus food, manage requests, and track active pickups.
          </p>
        </div>
        <Link
          to="/receiver/explore"
          className="inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40] transition-colors"
        >
          <Compass className="h-4 w-4" />
          Explore Food
        </Link>
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatCard icon={ClipboardList} label="Total Requests" value={stats.total} />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={Truck}
            label="Active Approved Pickups"
            value={stats.approved}
            accent="blue"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard icon={CheckCircle2} label="Completed Requests" value={stats.completed} />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={PackageCheck}
            label="Units Received"
            value={stats.unitsReceived}
            subtitle="Completed deliveries"
          />
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="foodloop-card p-6">
          <h2 className="text-base font-bold text-[#182B22]">Request Status Overview</h2>
          <p className="text-xs text-[#718078] mb-4">Your food request breakdown</p>
          {chartData.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#718078]">
              Submit a food request to see status analytics.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EAE5" vertical={false} />
                  <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#718078' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#718078' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E4EAE5',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" name="Requests" fill="#16865B" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="foodloop-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#182B22]">Recent Requests</h2>
              <p className="text-xs text-[#718078]">Latest updates on your food pickups</p>
            </div>
            <Link
              to="/receiver/requests"
              className="text-xs font-semibold text-[#16865B] hover:text-[#105C40]"
            >
              View All &rarr;
            </Link>
          </div>

          {requests.length === 0 ? (
            <EmptyState
              title="No requests yet"
              description="Explore available donations nearby to submit your first request."
            />
          ) : (
            <div className="space-y-3">
              {requests.slice(0, 5).map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#182B22]">
                      {req.donation?.food_name}
                    </p>
                    <p className="text-xs text-[#718078]">
                      {req.requested_quantity} {req.donation?.unit} &bull;{' '}
                      {formatDateTime(req.requested_at)}
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
