import { useEffect, useState } from 'react';
import { UserCheck } from 'lucide-react';
import DataTable from '../../components/ui/DataTable';
import SkeletonLoader from '../../components/ui/SkeletonLoader';
import StatusBadge from '../../components/ui/StatusBadge';
import Button from '../../components/ui/Button';
import { PageTransition } from '../../components/motion/MotionPrimitives';
import { useToast } from '../../context/ToastContext';
import {
  adminAssignVolunteer,
  fetchAllPickupsAdmin,
  fetchAllProfiles,
} from '../../services/adminService';
import { formatDateTime } from '../../lib/formatters';

export default function VolunteerManagementPage() {
  const toast = useToast();
  const [pickups, setPickups] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [selectedVol, setSelectedVol] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [pickupRows, profiles] = await Promise.all([
        fetchAllPickupsAdmin(),
        fetchAllProfiles(),
      ]);
      setPickups(pickupRows);
      setVolunteers(profiles.filter((p) => p.role === 'volunteer' && !p.is_suspended));
    } catch (err) {
      toast.error(err.message || 'Unable to load volunteer assignments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAssign = async (pickupId) => {
    const volId = selectedVol[pickupId];
    if (!volId) {
      toast.warning('Select a volunteer first');
      return;
    }
    setBusyId(pickupId);
    try {
      await adminAssignVolunteer(pickupId, volId);
      toast.success('Volunteer assigned and notified.');
      await load();
    } catch (err) {
      toast.error(err.message || 'Failed to assign volunteer');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <SkeletonLoader variant="table" count={5} />;

  const columns = [
    {
      key: 'food',
      label: 'Food & Receiver',
      render: (p) => (
        <div>
          <p className="font-semibold text-[#182B22]">
            {p.request?.donation?.food_name} ({p.request?.approved_quantity}{' '}
            {p.request?.donation?.unit})
          </p>
          <p className="text-xs text-[#718078]">
            To: {p.request?.receiver?.organization_name || p.request?.receiver?.full_name}
          </p>
        </div>
      ),
    },
    {
      key: 'scheduled',
      label: 'Scheduled',
      render: (p) => (
        <span className="text-xs text-[#718078]">{formatDateTime(p.pickup_datetime)}</span>
      ),
    },
    {
      key: 'volunteer',
      label: 'Assigned Volunteer',
      render: (p) => (
        <span className="text-xs text-[#182B22]">
          {p.volunteer ? `${p.volunteer.full_name} (${p.volunteer.phone || '—'})` : 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (p) => <StatusBadge status={p.pickup_status} />,
    },
    {
      key: 'assign',
      label: 'Assign Volunteer',
      headerClass: 'text-right',
      cellClass: 'text-right',
      render: (p) =>
        ['Scheduled', 'Volunteer Assigned'].includes(p.pickup_status) ? (
          <div className="inline-flex items-center gap-2">
            <select
              value={selectedVol[p.id] || p.volunteer_id || ''}
              onChange={(e) =>
                setSelectedVol((prev) => ({ ...prev, [p.id]: e.target.value }))
              }
              className="rounded-lg border border-[#E4EAE5] bg-white px-2.5 py-1.5 text-xs focus:border-[#16865B] focus:outline-none"
            >
              <option value="">Choose volunteer...</option>
              {volunteers.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.full_name}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              icon={UserCheck}
              loading={busyId === p.id}
              onClick={() => handleAssign(p.id)}
            >
              Assign
            </Button>
          </div>
        ) : null,
    },
  ];

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#182B22]">
          Volunteer &amp; Pickup Management
        </h1>
        <p className="text-sm text-[#718078]">
          Coordinate volunteer assignments and monitor real-time pickup statuses.
        </p>
      </div>

      <DataTable
        columns={columns}
        rows={pickups}
        pageSize={10}
        emptyTitle="No pickups scheduled yet"
        emptyDescription="Approved requests generate pickup records that appear here."
      />
    </PageTransition>
  );
}
