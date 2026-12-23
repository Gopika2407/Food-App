import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Eye, PlusCircle, Trash2 } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  deleteDonation,
  fetchDonorDonations,
  triggerExpiryCheck,
  updateDonation,
} from '../../services/foodService';
import { formatTimeRemaining, getAvailableQuantity } from '../../lib/formatters';

export default function MyDonationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [donations, setDonations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null); // { type: 'delete'|'cancel', donation }
  const [busy, setBusy] = useState(false);

  const loadDonations = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await triggerExpiryCheck();
      const data = await fetchDonorDonations(user.id);
      setDonations(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load donations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDonations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleConfirm = async () => {
    if (!confirmAction) return;
    const { type, donation } = confirmAction;
    setBusy(true);
    try {
      if (type === 'delete') {
        await deleteDonation(donation.id);
        setDonations((prev) => prev.filter((d) => d.id !== donation.id));
        toast.success('Donation deleted.');
      } else {
        await updateDonation(donation.id, { status: 'Cancelled' });
        toast.success('Listing cancelled.');
        await loadDonations();
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(err.message || 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const visible = donations.filter((d) =>
    statusFilter === 'ALL' ? true : d.status === statusFilter
  );

  if (loading) return <SkeletonLoader variant="table" count={5} />;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#182B22]">My Donations</h1>
          <p className="text-sm text-[#718078]">
            Monitor quantities, deadlines, and manage active surplus food posts.
          </p>
        </div>
        <Link
          to="/donor/add"
          className="inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40] transition-colors"
        >
          <PlusCircle className="h-4 w-4" />
          New Donation
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {['ALL', 'Available', 'Partially Reserved', 'Fully Reserved', 'Collected', 'Completed', 'Expired'].map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'border-[#16865B] bg-[#E8F5EC] text-[#105C40]'
                  : 'border-[#E4EAE5] bg-white text-[#718078] hover:bg-[#F7F9F6]'
              }`}
            >
              {st === 'ALL' ? 'All Listings' : st}
            </button>
          )
        )}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title="No donations in this view"
          description="Publish surplus food to share with local receivers and NGOs."
          action={
            <Link
              to="/donor/add"
              className="rounded-xl bg-[#16865B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#105C40]"
            >
              Add Donation
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {visible.map((d) => {
            const avail = getAvailableQuantity(d);
            const countdown = formatTimeRemaining(d.safe_pickup_deadline);
            const canDelete =
              d.status === 'Available' &&
              Number(d.quantity_reserved) === 0 &&
              Number(d.quantity_collected) === 0;

            return (
              <div
                key={d.id}
                className="foodloop-card foodloop-card-hover p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <img
                    src={
                      d.image_url ||
                      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={d.food_name}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover bg-[#E8F5EC]"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#182B22]">{d.food_name}</h3>
                      <StatusBadge status={d.status} />
                    </div>
                    <p className="text-xs text-[#718078]">
                      {d.category?.category_name || 'Food'} &bull; Available: {avail} /{' '}
                      {d.quantity_total} {d.unit} &bull; Collected: {d.quantity_collected} {d.unit}
                    </p>
                    <p className="text-xs text-[#718078]">
                      Deadline:{' '}
                      <span
                        className={
                          countdown.isExpired
                            ? 'text-red-600 font-semibold'
                            : 'font-semibold text-[#182B22]'
                        }
                      >
                        {countdown.text}
                      </span>{' '}
                      &bull; {d.pickup_address}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/donor/donations/${d.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4EAE5] bg-[#F7F9F6] px-3 py-2 text-xs font-semibold text-[#182B22] hover:bg-[#E8F5EC]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Details
                  </Link>
                  {['Available', 'Partially Reserved'].includes(d.status) && (
                    <Link
                      to={`/donor/edit/${d.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4EAE5] bg-white px-3 py-2 text-xs font-semibold text-[#182B22] hover:bg-[#F7F9F6]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                  )}
                  {canDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: 'delete', donation: d })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  ) : (
                    ['Available', 'Partially Reserved'].includes(d.status) && (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'cancel', donation: d })}
                        className="rounded-xl border border-[#F2A65A]/45 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        Cancel Listing
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
        busy={busy}
        title={
          confirmAction?.type === 'delete' ? 'Delete Food Donation' : 'Cancel Active Listing'
        }
        message={
          confirmAction?.type === 'delete'
            ? `Are you sure you want to permanently delete "${confirmAction?.donation?.food_name}"?`
            : `Cancel "${confirmAction?.donation?.food_name}" so no new requests can be submitted?`
        }
        confirmLabel={confirmAction?.type === 'delete' ? 'Delete Listing' : 'Cancel Listing'}
      />
    </PageTransition>
  );
}
