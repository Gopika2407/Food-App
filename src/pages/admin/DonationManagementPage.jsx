import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { adminRemoveDonation, fetchAllDonationsAdmin } from '../../services/adminService';
import { formatDateTime } from '../../lib/formatters';

export default function DonationManagementPage() {
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAllDonationsAdmin();
      setDonations(data);
    } catch (err) {
      toast.error(err.message || 'Unable to load donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfirmRemove = async (reason) => {
    if (!removeTarget) return;
    setBusy(true);
    try {
      await adminRemoveDonation(removeTarget.id, reason || 'Removed by administrator');
      toast.success('Donation cancelled and donor notified.');
      setRemoveTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to remove donation');
    } finally {
      setBusy(false);
    }
  };

  const visible = donations.filter((d) => {
    if (filter !== 'ALL' && d.status !== filter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        d.food_name?.toLowerCase().includes(q) ||
        d.donor?.full_name?.toLowerCase().includes(q) ||
        d.donor?.organization_name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) return <SkeletonLoader variant="table" count={6} />;

  const columns = [
    {
      key: 'food',
      label: 'Food Listing',
      render: (d) => (
        <div>
          <p className="font-semibold text-[#182B22]">{d.food_name}</p>
          <p className="text-xs text-[#718078]">{d.category?.category_name}</p>
        </div>
      ),
    },
    {
      key: 'donor',
      label: 'Donor',
      render: (d) => (
        <span className="text-xs text-[#718078]">
          {d.donor?.organization_name || d.donor?.full_name}
        </span>
      ),
    },
    {
      key: 'qty',
      label: 'Qty (Total/Res/Col)',
      render: (d) => (
        <span className="text-xs text-[#182B22]">
          {d.quantity_total} / {d.quantity_reserved} / {d.quantity_collected} {d.unit}
        </span>
      ),
    },
    {
      key: 'deadline',
      label: 'Deadline',
      render: (d) => (
        <span className="text-xs text-[#718078]">{formatDateTime(d.safe_pickup_deadline)}</span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: 'moderation',
      label: 'Moderation',
      headerClass: 'text-right',
      cellClass: 'text-right',
      render: (d) =>
        !['Cancelled', 'Completed'].includes(d.status) ? (
          <button
            type="button"
            onClick={() => setRemoveTarget(d)}
            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Remove
          </button>
        ) : null,
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">Donation Management</h1>
        <p className="text-sm text-[#718078]">
          Inspect all active, completed, and expired listings across the platform.
        </p>
      </div>

      <div className="foodloop-card p-4 space-y-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search food listing or donor..."
        />
        <div className="flex flex-wrap gap-1.5">
          {[
            'ALL',
            'Available',
            'Partially Reserved',
            'Fully Reserved',
            'Collected',
            'Completed',
            'Expired',
            'Cancelled',
          ].map((st) => (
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
      </div>

      <DataTable
        columns={columns}
        rows={visible}
        pageSize={10}
        emptyTitle="No donations match your filter"
        emptyDescription="Try another status tab or clear the search input."
      />

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        busy={busy}
        title="Remove Unsafe or Policy-Violating Listing"
        message={`Removing "${removeTarget?.food_name}" will cancel it, reject pending requests, and notify the donor.`}
        inputLabel="Reason for removal *"
        inputPlaceholder="e.g., Expired food safety window or inaccurate labeling"
        defaultInputValue="Unsafe or policy violation"
        confirmLabel="Remove Listing"
      />
    </PageTransition>
  );
}
