import { motion } from 'framer-motion';

export default function EmptyState({
  icon: Icon = null,
  title = 'Nothing here yet',
  description = 'Items will appear here once available.',
  action = null,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="foodloop-card flex flex-col items-center justify-center px-6 py-12 text-center"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E8F5EC] text-[#16865B]">
        {Icon ? (
          <Icon className="h-7 w-7" />
        ) : (
          <svg viewBox="0 0 48 48" fill="none" className="h-9 w-9" aria-hidden="true">
            <path
              d="M9 27c0 6.627 6.716 12 15 12s15-5.373 15-12H9Z"
              fill="#FFFFFF"
              stroke="#16865B"
              strokeWidth="2.2"
            />
            <path
              d="M18 22c0-4.97 4.03-9 9-9h4v2.5c0 4.97-4.03 9-9 9h-4V22Z"
              fill="#16865B"
              fillOpacity="0.18"
              stroke="#16865B"
              strokeWidth="2"
            />
            <circle cx="35" cy="14" r="3" fill="#F2A65A" />
          </svg>
        )}
      </div>
      <h3 className="mt-4 text-base font-bold text-[#182B22]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[#718078] leading-relaxed">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
