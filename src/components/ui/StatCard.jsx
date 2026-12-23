import { motion } from 'framer-motion';

export default function StatCard({ icon: Icon, label, value, subtitle, accent = 'green' }) {
  const accentBg =
    accent === 'amber'
      ? 'bg-[#F2A65A]/15 text-[#b56718]'
      : accent === 'blue'
      ? 'bg-sky-50 text-sky-700'
      : 'bg-[#E8F5EC] text-[#16865B]';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="foodloop-card foodloop-card-hover p-5 flex items-start justify-between gap-4"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#718078]">{label}</p>
        <p className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#182B22]">
          {value}
        </p>
        {subtitle && <p className="mt-1.5 text-xs text-[#718078]">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentBg}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
    </motion.div>
  );
}
