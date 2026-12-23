import { useEffect, useState } from 'react';
import DataTable from '../../components/ui/DataTable';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { fetchAllRequestsAdmin } from '../../services/adminService';
import { formatDateTime } from '../../lib/formatters';

export default function RequestManagementPage() {
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchAllRequestsAdmin();
        if (active) setRequests(data);
      } catch (err) {
        toast.error(err.message || 'Unable to load requests');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [toast]);

  if (loading) return <SkeletonLoader variant="table" count={6} />;

  const visible = requests.filter((r) => (filter === 'ALL' ? true : r.status === filter));

  const columns = [
    {
      key: 'donation',
      label: 'Food Donation',
      render: (r) => (
        <span className="font-semibold text-[#182B22]">{r.donation?.food_name}</span>
      ),
    },
    {
      key: 'receiver',
      label: 'Receiver',
      render: (r) => (
        <span className="text-xs text-[#718078]">
          {r.receiver?.organization_name || r.receiver?.full_name} ({r.receiver?.email})
        </span>
      ),
    },
    {
      key: 'qty',
      label: 'Requested / Approved',
      render: (r) => (
        <span className="text-xs text-[#182B22]">
          {r.requested_quantity} / {r.approved_quantity ?? '—'} {r.donation?.unit}
        </span>
      ),
    },
    {
      key: 'requested_at',
      label: 'Requested At',
      render: (r) => (
        <span className="text-xs text-[#718078]">{formatDateTime(r.requested_at)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">Request Management</h1>
        <p className="text-sm text-[#718078]">
          Monitor food requests, approvals, cancellations, and fulfillment across the platform.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {['ALL', 'Pending', 'Approved', 'Completed', 'Rejected', 'Cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
              filter === st
                ? 'border-[#16865B] bg-[#E8F5EC] text-[#105C40]'
                : 'border-[#E4EAE5] bg-white text-[#718078] hover:bg-[#F7F9F6]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        rows={visible}
        pageSize={10}
        emptyTitle="No requests in this status"
        emptyDescription="Food requests submitted by receivers appear here."
      />
    </PageTransition>
  );
}
