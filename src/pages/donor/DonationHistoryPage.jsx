import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchDonorDonations } from '../../services/foodService';
import { formatDateTime } from '../../lib/formatters';

export default function DonationHistoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        const data = await fetchDonorDonations(user.id);
        if (active) setDonations(data);
      } catch (err) {
        toast.error(err.message || 'Failed to load history');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user, toast]);

  if (loading) return <SkeletonLoader variant="table" count={5} />;

  const past = donations.filter((d) =>
    ['Collected', 'Completed', 'Expired', 'Cancelled'].includes(d.status)
  );

  const columns = [
    {
      key: 'food_name',
      label: 'Food',
      render: (d) => <span className="font-semibold text-[#182B22]">{d.food_name}</span>,
    },
    {
      key: 'quantity_total',
      label: 'Quantity',
      render: (d) => (
        <span className="text-[#718078]">
          {d.quantity_total} {d.unit}
        </span>
      ),
    },
    {
      key: 'quantity_collected',
      label: 'Collected',
      render: (d) => (
        <span className="text-[#718078]">
          {d.quantity_collected} {d.unit}
        </span>
      ),
    },
    {
      key: 'safe_pickup_deadline',
      label: 'Deadline',
      render: (d) => (
        <span className="text-[#718078]">{formatDateTime(d.safe_pickup_deadline)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'actions',
      label: 'Details',
      headerClass: 'text-right',
      cellClass: 'text-right',
      render: (d) => (
        <Link
          to={`/donor/donations/${d.id}`}
          className="text-xs font-semibold text-[#16865B] hover:underline"
        >
          View
        </Link>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">Donation History</h1>
        <p className="text-sm text-[#718078]">
          Archive of completed, collected, expired, and cancelled food donations.
        </p>
      </div>

      <DataTable
        columns={columns}
        rows={past}
        emptyTitle="No archived donations yet"
        emptyDescription="Completed, expired, and cancelled listings will appear here."
      />
    </PageTransition>
  );
}
