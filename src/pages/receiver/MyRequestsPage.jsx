import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Truck, XCircle } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { cancelFoodRequest, fetchReceiverRequests } from '../../services/requestService';
import { createReview } from '../../services/foodService';
import { formatDateTime } from '../../lib/formatters';

export default function MyRequestsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('active');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await fetchReceiverRequests(user.id);
      setRequests(data);
    } catch (err) {
      toast.error(err.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await cancelFoodRequest(cancelTarget.id);
      toast.success('Request cancelled and reserved food released.');
      setCancelTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to cancel request');
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSavingReview(true);
    try {
      await createReview({
        reviewerId: user.id,
        reviewedUserId: reviewTarget.donation.donor_id,
        rating: Number(rating),
        comment: comment.trim(),
      });
      toast.success('Thank you for rating this food donor!');
      setReviewTarget(null);
      setComment('');
    } catch (err) {
      toast.error(err.message || 'Unable to submit review');
    } finally {
      setSavingReview(false);
    }
  };

  if (loading) return <SkeletonLoader variant="table" count={4} />;

  const visible = requests.filter((r) =>
    tab === 'active'
      ? ['Pending', 'Approved'].includes(r.status)
      : ['Completed', 'Rejected', 'Cancelled'].includes(r.status)
  );

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#182B22]">My Requests &amp; History</h1>
          <p className="text-sm text-[#718078]">
            Track request approvals, cancel eligible requests, and review completed deliveries.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#E4EAE5] bg-white p-1">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'active'
                ? 'bg-[#16865B] text-white'
                : 'text-[#718078] hover:text-[#182B22]'
            }`}
          >
            Active Requests
          </button>
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'history'
                ? 'bg-[#16865B] text-white'
                : 'text-[#718078] hover:text-[#182B22]'
            }`}
          >
            Request History
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          title={tab === 'active' ? 'No active requests' : 'No past requests yet'}
          description="Browse available food donations to request surplus meals for your community."
          action={
            <Link
              to="/receiver/explore"
              className="rounded-xl bg-[#16865B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#105C40]"
            >
              Explore Food
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((req) => {
            const pickupStatus = req.pickup?.pickup_status;
            const canCancel =
              req.status === 'Pending' ||
              (req.status === 'Approved' &&
                !['Picked Up', 'Delivered', 'Completed'].includes(pickupStatus));

            return (
              <div
                key={req.id}
                className="foodloop-card foodloop-card-hover p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#182B22]">
                      {req.donation?.food_name}
                    </h3>
                    <StatusBadge status={req.status} />
                    {pickupStatus && <StatusBadge status={pickupStatus} />}
                  </div>
                  <p className="text-xs text-[#718078]">
                    Requested: <strong>{req.requested_quantity}</strong> {req.donation?.unit}
                    {req.approved_quantity
                      ? ` • Approved: ${req.approved_quantity} ${req.donation?.unit}`
                      : ''}
                    {' • '}
                    {formatDateTime(req.requested_at)}
                  </p>
                  <p className="text-xs text-[#718078]">{req.donation?.pickup_address}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {req.status === 'Approved' && (
                    <Link
                      to="/receiver/tracking"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#E8F5EC] px-3.5 py-2 text-xs font-semibold text-[#105C40] hover:bg-[#d8eee0]"
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Track Pickup &amp; QR
                    </Link>
                  )}
                  {canCancel && (
                    <Button
                      variant="danger"
                      size="sm"
                      icon={XCircle}
                      onClick={() => setCancelTarget(req)}
                    >
                      Cancel Request
                    </Button>
                  )}
                  {req.status === 'Completed' && req.donation?.donor_id && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Star}
                      onClick={() => setReviewTarget(req)}
                    >
                      Rate Donor
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        busy={cancelling}
        title="Cancel Food Request"
        message={`Cancel your request for "${cancelTarget?.donation?.food_name}"? Reserved quantities will be released back to the listing.`}
        confirmLabel="Cancel Request"
      />

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Rate Donor — ${reviewTarget?.donation?.food_name || ''}`}
      >
        <form onSubmit={handleReviewSubmit} className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className={`p-1 cursor-pointer ${
                  star <= rating ? 'text-[#F2A65A]' : 'text-[#E4EAE5]'
                }`}
              >
                <Star className="h-6 w-6 fill-current" />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share feedback on packaging and food quality..."
            className="foodloop-input p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={savingReview}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </PageTransition>
  );
}
