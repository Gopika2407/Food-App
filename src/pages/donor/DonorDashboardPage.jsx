import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Package, PlusCircle, Sparkles } from 'lucide-react';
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
import { fetchDonorDonations, triggerExpiryCheck } from '../../services/foodService';
import { fetchDonorRequests } from '../../services/requestService';
import { formatDateTime } from '../../lib/formatters';

export default function DonorDashboardPage() {
  const { user, profile, isSuspended } = useAuth();
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        await triggerExpiryCheck();
        const [donList, reqList] = await Promise.all([
          fetchDonorDonations(user.id),
          fetchDonorRequests(user.id),
        ]);
        if (!active) return;
        setDonations(donList);
        setRequests(reqList);
      } catch (err) {
        toast.error(err.message || 'Failed to load donor dashboard');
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
    const activeDonations = donations.filter((d) =>
      ['Available', 'Partially Reserved', 'Fully Reserved'].includes(d.status)
    ).length;
    const pendingReqs = requests.filter((r) => r.status === 'Pending').length;
    const completedDonations = donations.filter((d) =>
      ['Collected', 'Completed'].includes(d.status)
    ).length;
    const collectedUnits = donations.reduce(
      (sum, d) => sum + Number(d.quantity_collected || 0),
      0
    );
    return {
      totalDonations: donations.length,
      activeDonations,
      pendingReqs,
      completedDonations,
      collectedUnits,
    };
  }, [donations, requests]);

  const chartData = useMemo(() => {
    const counts = {};
    donations.forEach((d) => {
      counts[d.status] = (counts[d.status] || 0) + 1;
    });
    return Object.entries(counts).map(([status, count]) => ({ status, count }));
  }, [donations]);

  if (loading) return <SkeletonLoader variant="dashboard" />;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
            Donor Overview
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
            Welcome back, {profile?.organization_name || profile?.full_name || 'Partner'}
          </h1>
          <p className="mt-1 text-sm text-[#718078]">
            Manage surplus food posts, review incoming requests, and track collections.
          </p>
        </div>
        {!isSuspended && (
          <Link
            to="/donor/add"
            className="inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#105C40] transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            Add Donation
          </Link>
        )}
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatCard
            icon={Package}
            label="Total Donations"
            value={stats.totalDonations}
            subtitle={`${stats.collectedUnits} units collected`}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={Sparkles}
            label="Active Donations"
            value={stats.activeDonations}
            subtitle="Live or reserved listings"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={ClipboardList}
            label="Pending Requests"
            value={stats.pendingReqs}
            accent="amber"
            subtitle="Awaiting your approval"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={CheckCircle2}
            label="Completed Donations"
            value={stats.completedDonations}
            subtitle="Collected & delivered"
          />
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Donation Performance Chart */}
        <div className="foodloop-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#182B22]">Donation Performance</h2>
              <p className="text-xs text-[#718078]">Status distribution across your food posts</p>
            </div>
          </div>
          {chartData.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#718078]">
              Publish a donation to see distribution analytics.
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
                  <Bar dataKey="count" name="Listings" fill="#16865B" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="foodloop-card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#182B22]">Recent Donation Activity</h2>
              <p className="text-xs text-[#718078]">Latest receiver requests &amp; listings</p>
            </div>
            <Link
              to="/donor/requests"
              className="text-xs font-semibold text-[#16865B] hover:text-[#105C40]"
            >
              View Requests &rarr;
            </Link>
          </div>

          {requests.length === 0 && donations.length === 0 ? (
            <EmptyState
              title="No activity yet"
              description="Publish your first surplus food donation to start receiving community requests."
            />
          ) : requests.length > 0 ? (
            <div className="space-y-3">
              {requests.slice(0, 5).map((req) => (
                <Link
                  key={req.id}
                  to={`/donor/donations/${req.donation_id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-3.5 hover:border-[#16865B]/35 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#182B22]">
                      {req.donation?.food_name}
                    </p>
                    <p className="text-xs text-[#718078]">
                      {req.receiver?.organization_name || req.receiver?.full_name} &bull;{' '}
                      {req.requested_quantity} {req.donation?.unit}
                    </p>
                    <p className="text-[11px] text-[#718078]/85 mt-0.5">
                      {formatDateTime(req.requested_at)}
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {donations.slice(0, 5).map((d) => (
                <Link
                  key={d.id}
                  to={`/donor/donations/${d.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] p-3.5 hover:border-[#16865B]/35 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#182B22]">{d.food_name}</p>
                    <p className="text-xs text-[#718078]">
                      {d.quantity_total} {d.unit} &bull; {formatDateTime(d.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={d.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
