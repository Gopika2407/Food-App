import { useEffect, useState } from 'react';
import EmptyState from '../../components/ui/EmptyState';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import StatusBadge from '../../components/ui/StatusBadge';
import { useToast } from '../../context/ToastContext';
import {
  adminRemoveDonation,
  fetchAllComplaintsAdmin,
  updateComplaintAdmin,
} from '../../services/adminService';
import { formatDateTime } from '../../lib/formatters';

export default function ComplaintsManagementPage() {
  const toast = useToast();
  const [complaints, setComplaints] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAllComplaintsAdmin();
      setComplaints(data);
      const initNotes = {};
      data.forEach((c) => {
        initNotes[c.id] = c.admin_notes || '';
      });
      setNotes(initNotes);
    } catch (err) {
      toast.error(err.message || 'Unable to load complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStatusUpdate = async (complaint, status) => {
    setBusyId(complaint.id);
    try {
      await updateComplaintAdmin(complaint.id, {
        status,
        admin_notes: notes[complaint.id] || '',
      });
      toast.success(`Complaint marked as ${status}.`);
      await load();
    } catch (err) {
      toast.error(err.message || 'Unable to update complaint');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFlaggedDonation = async (complaint) => {
    if (!complaint.donation_id) return;
    setBusyId(complaint.id);
    try {
      await adminRemoveDonation(complaint.donation_id, 'Removed following safety complaint');
      await updateComplaintAdmin(complaint.id, {
        status: 'Resolved',
        admin_notes: notes[complaint.id] || 'Flagged listing removed by admin.',
      });
      toast.success('Flagged donation removed and complaint resolved.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading complaints queue..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#172B22]">Complaints &amp; Safety Reports</h1>
        <p className="text-sm text-[#51665C]">
          Investigate user reports, resolve disputes, and remove unsafe food listings.
        </p>
      </div>

      {complaints.length === 0 ? (
        <EmptyState
          title="No complaints reported"
          description="User safety reports and listing flags will appear here for review."
        />
      ) : (
        <div className="space-y-4">
          {complaints.map((c) => (
            <div key={c.id} className="foodloop-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#172B22]">
                      {c.donation?.food_name || 'General Platform Complaint'}
                    </p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-[#51665C] mt-0.5">
                    Reported by {c.reporter?.full_name} ({c.reporter?.email}) &bull;{' '}
                    {formatDateTime(c.created_at)}
                  </p>
                </div>

                {c.donation_id && c.donation?.status !== 'Cancelled' && (
                  <button
                    type="button"
                    disabled={busyId === c.id}
                    onClick={() => handleRemoveFlaggedDonation(c)}
                    className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                  >
                    Remove Flagged Listing
                  </button>
                )}
              </div>

              <p className="rounded-xl bg-[#F8FAF9] p-3 text-sm text-[#172B22] border border-[#E5EDE9]">
                {c.description}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  value={notes[c.id] || ''}
                  onChange={(e) => setNotes((p) => ({ ...p, [c.id]: e.target.value }))}
                  placeholder="Admin resolution notes..."
                  className="flex-1 min-w-[220px] rounded-xl border border-[#E5EDE9] bg-white px-3 py-2 text-xs"
                />
                <div className="flex gap-1.5">
                  {['Under Review', 'Resolved', 'Dismissed'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleStatusUpdate(c, st)}
                      className="rounded-xl border border-[#E5EDE9] bg-[#F8FAF9] px-3 py-2 text-xs font-semibold text-[#172B22] hover:bg-[#E8F7EF]"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
