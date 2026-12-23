import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';
import { formatDateTime } from '../../lib/formatters';
import { EASE_OUT } from '../motion/MotionPrimitives';

export default function NotificationPanel() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-xl border border-[#E4EAE5] bg-white p-2 text-[#182B22] transition-colors hover:bg-[#E8F5EC] cursor-pointer"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <motion.span
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#16865B] px-1 text-[10px] font-bold text-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[#E4EAE5] bg-white shadow-xl z-50 overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E4EAE5] bg-[#F7F9F6] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#182B22]">Notifications</span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#E8F5EC] px-2 py-0.5 text-[10px] font-bold text-[#105C40]">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#16865B] hover:text-[#105C40] cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto divide-y divide-[#E4EAE5]">
              {notifications.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#718078]">
                  No notifications yet. Real-time updates on requests and pickups appear here.
                </p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => markAsRead(n.id)}
                    className={`w-full text-left px-4 py-3 transition-colors hover:bg-[#F7F9F6] cursor-pointer ${
                      !n.is_read ? 'bg-[#E8F5EC]/50' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#182B22]">{n.title}</p>
                      {!n.is_read && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#16865B]" />
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-[#718078] leading-relaxed">{n.message}</p>
                    <p className="mt-1 text-[10px] text-[#718078]/80">
                      {formatDateTime(n.created_at)}
                    </p>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
