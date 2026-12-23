import { useEffect, useState } from 'react';
import { Ban, CheckCircle, ShieldCheck, XCircle } from 'lucide-react';
import DataTable from '../../components/ui/DataTable';
import SearchBar from '../../components/ui/SearchBar';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import { adminUpdateUserStatus, fetchAllProfiles } from '../../services/adminService';

export default function UserManagementPage() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null); // { user, updates, title, message, msg }
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAllProfiles();
      setUsers(data);
    } catch (err) {
      toast.error(err.message || 'Unable to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConfirmUpdate = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    try {
      await adminUpdateUserStatus({
        userId: confirmTarget.user.id,
        ...confirmTarget.updates,
      });
      toast.success(confirmTarget.msg);
      setConfirmTarget(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to update user');
    } finally {
      setBusy(false);
    }
  };

  const visible = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.full_name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.organization_name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) return <SkeletonLoader variant="table" count={6} />;

  const columns = [
    {
      key: 'user',
      label: 'User / Organization',
      render: (u) => (
        <div>
          <p className="font-semibold text-[#182B22]">{u.full_name}</p>
          <p className="text-xs text-[#718078]">
            {u.organization_name ? `${u.organization_name} • ` : ''}
            {u.email}
          </p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (u) => (
        <span className="capitalize text-xs font-semibold text-[#182B22]">{u.role}</span>
      ),
    },
    {
      key: 'verification_status',
      label: 'Verification',
      render: (u) => <StatusBadge status={u.verification_status} />,
    },
    {
      key: 'account_state',
      label: 'Account State',
      render: (u) => <StatusBadge status={u.is_suspended ? 'suspended' : 'verified'} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClass: 'text-right',
      cellClass: 'text-right',
      render: (u) => (
        <div className="inline-flex flex-wrap justify-end gap-1.5">
          {u.verification_status !== 'verified' && (
            <button
              type="button"
              onClick={() =>
                setConfirmTarget({
                  user: u,
                  updates: { verificationStatus: 'verified' },
                  title: 'Verify User Account',
                  message: `Mark "${u.organization_name || u.full_name}" as verified?`,
                  msg: `${u.full_name} verified`,
                  variant: 'primary',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg bg-[#E8F5EC] px-2.5 py-1.5 text-xs font-semibold text-[#105C40] hover:bg-[#d8eee0] cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verify
            </button>
          )}
          {u.verification_status === 'pending' && (
            <button
              type="button"
              onClick={() =>
                setConfirmTarget({
                  user: u,
                  updates: { verificationStatus: 'rejected' },
                  title: 'Reject Verification',
                  message: `Reject verification request for "${u.full_name}"?`,
                  msg: `${u.full_name} verification rejected`,
                  variant: 'dangerSolid',
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
          )}
          {u.role !== 'admin' && (
            <button
              type="button"
              onClick={() =>
                setConfirmTarget({
                  user: u,
                  updates: { isSuspended: !u.is_suspended },
                  title: u.is_suspended ? 'Reactivate Account' : 'Suspend Account',
                  message: u.is_suspended
                    ? `Restore full access for "${u.full_name}"?`
                    : `Suspend "${u.full_name}"? They will not be able to create listings, requests, or pickups.`,
                  msg: u.is_suspended
                    ? `${u.full_name} reactivated`
                    : `${u.full_name} suspended`,
                  variant: u.is_suspended ? 'primary' : 'dangerSolid',
                })
              }
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                u.is_suspended
                  ? 'bg-[#16865B] text-white'
                  : 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
              }`}
            >
              {u.is_suspended ? (
                <>
                  <CheckCircle className="h-3.5 w-3.5" />
                  Reactivate
                </>
              ) : (
                <>
                  <Ban className="h-3.5 w-3.5" />
                  Suspend
                </>
              )}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">
          User &amp; Verification Management
        </h1>
        <p className="text-sm text-[#718078]">
          Verify donor and NGO accounts, and suspend or reactivate accounts when needed.
        </p>
      </div>

      <div className="foodloop-card p-4 flex flex-wrap items-center justify-between gap-3">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search by name, organization, or email..."
          className="flex-1 min-w-[220px]"
        />

        <div className="flex flex-wrap gap-1.5">
          {['all', 'donor', 'receiver', 'volunteer', 'admin'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize border transition-colors cursor-pointer ${
                roleFilter === r
                  ? 'border-[#16865B] bg-[#E8F5EC] text-[#105C40]'
                  : 'border-[#E4EAE5] bg-white text-[#718078] hover:bg-[#F7F9F6]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={visible}
        pageSize={10}
        emptyTitle="No matching users found"
        emptyDescription="Try clearing the search query or switching role filters."
      />

      <ConfirmDialog
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmUpdate}
        busy={busy}
        title={confirmTarget?.title}
        message={confirmTarget?.message}
        variant={confirmTarget?.variant || 'primary'}
        confirmLabel="Confirm"
      />
    </PageTransition>
  );
}
