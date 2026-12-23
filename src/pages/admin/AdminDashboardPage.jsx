import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  Package,
  RefreshCw,
  Truck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../components/ui/StatCard';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import Button from '../../components/ui/Button';
import { PageTransition, StaggerGrid, StaggerItem } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { fetchPlatformAnalytics, triggerExpiryCheck } from '../../services/foodService';
import { fetchAllRequestsAdmin } from '../../services/adminService';

const PIE_COLORS = ['#16865B', '#105C40', '#F2A65A', '#34D399', '#0D9488', '#718078'];

export default function AdminDashboardPage() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [runningExpiry, setRunningExpiry] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [data, allRequests] = await Promise.all([
        fetchPlatformAnalytics(),
        fetchAllRequestsAdmin(),
      ]);
      setAnalytics(data);
      setPendingRequestsCount(
        (allRequests || []).filter((r) => r.status === 'Pending').length
      );
    } catch (err) {
      toast.error(err.message || 'Unable to load admin analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRunExpiry = async () => {
    setRunningExpiry(true);
    try {
      const res = await triggerExpiryCheck();
      toast.success(
        `Expiry job complete: ${res?.expired_count ?? 0} expired, ${res?.reminded_count ?? 0} reminders sent.`
      );
      await load();
    } catch (err) {
      toast.error(err.message || 'Expiry check failed');
    } finally {
      setRunningExpiry(false);
    }
  };

  if (loading) return <SkeletonLoader variant="dashboard" />;

  const totalUsers =
    Number(analytics?.total_donors || 0) +
    Number(analytics?.total_receivers || 0) +
    Number(analytics?.active_volunteers || 0);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#16865B]">
            Platform Administration
          </span>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#182B22]">
            Admin Operations Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#718078]">
            Platform-wide oversight of users, food donations, requests, pickups, and safety.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          loading={runningExpiry}
          onClick={handleRunExpiry}
        >
          Run Expiry &amp; Reminder Job
        </Button>
      </div>

      <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StaggerItem>
          <StatCard
            icon={Users}
            label="Total Users"
            value={totalUsers}
            subtitle={`${analytics?.total_donors ?? 0} donors • ${analytics?.total_receivers ?? 0} receivers`}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={Package}
            label="Total Donations"
            value={analytics?.total_donations ?? 0}
            subtitle={`${Number(analytics?.total_quantity ?? 0).toLocaleString()} units listed`}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={CheckCircle2}
            label="Completed Donations"
            value={analytics?.completed_donations ?? 0}
            subtitle={`${analytics?.completed_pickups ?? 0} completed pickups`}
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={ClipboardList}
            label="Pending Requests"
            value={pendingRequestsCount}
            accent="amber"
            subtitle="Awaiting donor decision"
          />
        </StaggerItem>
        <StaggerItem>
          <StatCard
            icon={Truck}
            label="Active Volunteers"
            value={analytics?.active_volunteers ?? 0}
            accent="blue"
            subtitle="Verified drivers"
          />
        </StaggerItem>
      </StaggerGrid>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="foodloop-card p-6">
          <h2 className="text-base font-bold text-[#182B22]">Monthly Donation Trends</h2>
          <p className="text-xs text-[#718078] mb-4">Donations published over the last 12 months</p>
          {!analytics?.monthly_trends?.length ? (
            <div className="py-12 text-center text-xs text-[#718078]">
              No monthly donation data recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthly_trends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EAE5" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718078' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#718078' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E4EAE5',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="donations" name="Donations" fill="#16865B" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="foodloop-card p-6">
          <h2 className="text-base font-bold text-[#182B22]">Food Category Distribution</h2>
          <p className="text-xs text-[#718078] mb-4">Share of donations by food category</p>
          {!analytics?.category_distribution?.length ? (
            <div className="py-12 text-center text-xs text-[#718078]">
              No category distribution data yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.category_distribution}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={88}
                    label={(entry) => entry.name}
                  >
                    {analytics.category_distribution.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E4EAE5',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/admin/users"
          className="foodloop-card foodloop-card-hover p-5 flex items-center gap-3.5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#16865B]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#182B22]">Verify Donors &amp; NGOs</p>
            <p className="text-xs text-[#718078]">Approve pending accounts or suspend</p>
          </div>
        </Link>

        <Link
          to="/admin/donations"
          className="foodloop-card foodloop-card-hover p-5 flex items-center gap-3.5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F2A65A]/15 text-[#b56718]">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#182B22]">Monitor Expired &amp; Active Posts</p>
            <p className="text-xs text-[#718078]">Inspect or remove unsafe listings</p>
          </div>
        </Link>

        <Link
          to="/admin/complaints"
          className="foodloop-card foodloop-card-hover p-5 flex items-center gap-3.5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <FileWarning className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#182B22]">Resolve Complaints</p>
            <p className="text-xs text-[#718078]">Review flagged donations and reports</p>
          </div>
        </Link>
      </div>
    </PageTransition>
  );
}
