import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchVolunteerPickups } from '../../services/pickupService';
import { formatDateTime } from '../../lib/formatters';

export default function VolunteerHistoryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        const data = await fetchVolunteerPickups(user.id);
        if (active) {
          setPickups(
            data.filter((p) => ['Delivered', 'Completed', 'Cancelled'].includes(p.pickup_status))
          );
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load volunteer history');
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

  const columns = [
    {
      key: 'food',
      label: 'Food Item',
      render: (p) => (
        <span className="font-semibold text-[#182B22]">{p.request?.donation?.food_name}</span>
      ),
    },
    {
      key: 'qty',
      label: 'Quantity',
      render: (p) => (
        <span className="text-[#718078]">
          {p.request?.approved_quantity} {p.request?.donation?.unit}
        </span>
      ),
    },
    {
      key: 'collected',
      label: 'Collected',
      render: (p) => <span className="text-[#718078]">{formatDateTime(p.collected_at)}</span>,
    },
    {
      key: 'delivered',
      label: 'Delivered',
      render: (p) => <span className="text-[#718078]">{formatDateTime(p.delivered_at)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (p) => <StatusBadge status={p.pickup_status} />,
    },
    {
      key: 'actions',
      label: 'Details',
      headerClass: 'text-right',
      cellClass: 'text-right',
      render: (p) => (
        <Link
          to={`/volunteer/pickups/${p.id}`}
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
        <h1 className="text-2xl font-extrabold text-[#182B22]">Volunteer Delivery History</h1>
        <p className="text-sm text-[#718078]">
          Record of your completed and cancelled food rescue pickups.
        </p>
      </div>

      <DataTable
        columns={columns}
        rows={pickups}
        emptyTitle="No completed pickups yet"
        emptyDescription="Completed deliveries will appear in your impact log here."
      />
    </PageTransition>
  );
}
