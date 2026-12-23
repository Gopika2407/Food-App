import { motion } from 'framer-motion';

const STATUS_CLASSES = {
  Available: 'bg-[#E8F5EC] text-[#105C40] border-[#16865B]/25',
  'Partially Reserved': 'bg-amber-50 text-amber-900 border-[#F2A65A]/45',
  'Fully Reserved': 'bg-sky-50 text-sky-900 border-sky-200',
  Collected: 'bg-teal-50 text-teal-900 border-teal-200',
  Completed: 'bg-[#E8F5EC] text-[#105C40] border-[#16865B]/35',
  Expired: 'bg-red-50 text-red-700 border-red-200',
  Cancelled: 'bg-slate-100 text-[#718078] border-[#E4EAE5]',

  Pending: 'bg-amber-50 text-amber-900 border-[#F2A65A]/45',
  Approved: 'bg-[#E8F5EC] text-[#105C40] border-[#16865B]/25',
  Rejected: 'bg-red-50 text-red-700 border-red-200',

  Scheduled: 'bg-sky-50 text-sky-900 border-sky-200',
  'Volunteer Assigned': 'bg-indigo-50 text-indigo-900 border-indigo-200',
  'Picked Up': 'bg-teal-50 text-teal-900 border-teal-200',
  Delivered: 'bg-[#E8F5EC] text-[#105C40] border-[#16865B]/35',

  verified: 'bg-[#E8F5EC] text-[#105C40] border-[#16865B]/25',
  pending: 'bg-amber-50 text-amber-900 border-[#F2A65A]/45',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  suspended: 'bg-red-100 text-red-800 border-red-300',

  Open: 'bg-red-50 text-red-700 border-red-200',
  'Under Review': 'bg-amber-50 text-amber-900 border-[#F2A65A]/45',
  Resolved: 'bg-[#E8F5EC] text-[#105C40] border-[#16865B]/25',
  Dismissed: 'bg-slate-100 text-[#718078] border-[#E4EAE5]',
};

const LIVE_STATUSES = new Set([
  'Available',
  'Partially Reserved',
  'Pending',
  'Volunteer Assigned',
  'Picked Up',
  'Open',
]);

export default function StatusBadge({ status, className = '' }) {
  const styles =
    STATUS_CLASSES[status] || 'bg-slate-100 text-[#718078] border-[#E4EAE5]';
  const isLive = LIVE_STATUSES.has(status);

  return (
    <motion.span
      initial={{ opacity: 0.85, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.16 }}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${styles} ${className}`}
    >
      {isLive && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-55" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {status || 'Unknown'}
    </motion.span>
  );
}
