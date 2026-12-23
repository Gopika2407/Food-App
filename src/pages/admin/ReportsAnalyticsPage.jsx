import { useEffect, useState } from 'react';
import { Download, Leaf, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { fetchPlatformAnalytics } from '../../services/foodService';
import { estimateEnvironmentalImpact } from '../../lib/formatters';

export default function ReportsAnalyticsPage() {
  const toast = useToast();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchPlatformAnalytics();
        if (active) setAnalytics(data);
      } catch (err) {
        toast.error(err.message || 'Unable to load analytics');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  const handleExportCsv = () => {
    if (!analytics?.monthly_trends) return;
    const header = 'Month,Donations,Total Quantity,Collected Quantity\n';
    const rows = analytics.monthly_trends
      .map((m) => `${m.month},${m.donations},${m.total_quantity},${m.collected_quantity}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'foodloop-monthly-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Monthly CSV report downloaded.');
  };

  if (loading) return <SkeletonLoader variant="dashboard" />;

  const impact = estimateEnvironmentalImpact(analytics?.collected_quantity || 0);

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#182B22]">
            Reports &amp; Impact Analytics
          </h1>
          <p className="text-sm text-[#718078]">
            Measured database figures paired with clearly labeled environmental impact estimates.
          </p>
        </div>

        <Button size="sm" icon={Download} onClick={handleExportCsv}>
          Export Monthly CSV
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={TrendingUp}
          label="Measured Donations"
          value={analytics?.total_donations ?? 0}
          subtitle={`${analytics?.completed_donations ?? 0} completed`}
        />
        <StatCard
          icon={TrendingUp}
          label="Measured Units Collected"
          value={impact.measuredUnitsCollected}
          subtitle="Verified via QR handoffs"
        />
        <StatCard
          icon={Leaf}
          label="Estimated Food Rescued"
          value={`${impact.estimatedKgRescued} kg`}
          subtitle="Estimated (~0.45 kg / unit)"
        />
        <StatCard
          icon={Leaf}
          label="Estimated CO₂e Prevented"
          value={`${impact.estimatedCo2SavedKg} kg`}
          subtitle="Estimated (~2.5 kg CO₂e / kg)"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="foodloop-card p-6">
          <h2 className="text-base font-bold text-[#182B22]">
            Monthly Collected vs Listed Quantity
          </h2>
          <p className="text-xs text-[#718078] mb-4">12-month platform quantity trend</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics?.monthly_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4EAE5" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#718078' }} />
                <YAxis tick={{ fontSize: 11, fill: '#718078' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E4EAE5',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="total_quantity"
                  name="Listed Qty"
                  stroke="#718078"
                  fill="#E4EAE5"
                />
                <Area
                  type="monotone"
                  dataKey="collected_quantity"
                  name="Collected Qty"
                  stroke="#16865B"
                  fill="#E8F5EC"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="foodloop-card p-6">
          <h2 className="text-base font-bold text-[#182B22]">Quantity by Food Category</h2>
          <p className="text-xs text-[#718078] mb-4">Measured units donated per category</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.category_distribution || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E4EAE5" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#718078' }} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={130}
                  tick={{ fontSize: 11, fill: '#182B22' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E4EAE5',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="quantity"
                  name="Total Quantity"
                  fill="#16865B"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
