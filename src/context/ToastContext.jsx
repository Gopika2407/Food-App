import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { EASE_OUT } from '../components/motion/MotionPrimitives';

const ToastContext = createContext(null);

const STYLES = {
  success: {
    container: 'border-[#16865B]/25 bg-white text-[#182B22]',
    icon: CheckCircle2,
    iconClass: 'text-[#16865B]',
  },
  error: {
    container: 'border-red-200 bg-white text-red-950',
    icon: AlertCircle,
    iconClass: 'text-red-600',
  },
  warning: {
    container: 'border-[#F2A65A]/45 bg-white text-amber-950',
    icon: AlertTriangle,
    iconClass: 'text-[#F2A65A]',
  },
  info: {
    container: 'border-[#E4EAE5] bg-white text-[#182B22]',
    icon: Info,
    iconClass: 'text-[#16865B]',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', title = '') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type, title }]);
      setTimeout(() => dismissToast(id), 4500);
      return id;
    },
    [dismissToast]
  );

  const toast = {
    success: (msg, title) => showToast(msg, 'success', title),
    error: (msg, title) => showToast(msg, 'error', title),
    warning: (msg, title) => showToast(msg, 'warning', title),
    info: (msg, title) => showToast(msg, 'info', title),
  };

  return (
    <ToastContext.Provider value={{ toast, dismissToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((item) => {
            const cfg = STYLES[item.type] || STYLES.info;
            const Icon = cfg.icon;
            return (
              <motion.div
                key={item.id}
                role="status"
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${cfg.container}`}
              >
                <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cfg.iconClass}`} />
                <div className="min-w-0 flex-1">
                  {item.title && <p className="text-sm font-bold">{item.title}</p>}
                  <p className="text-sm text-[#182B22]/90 break-words">{item.message}</p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  className="rounded-lg p-1 text-[#718078] hover:bg-[#E8F5EC] hover:text-[#182B22] cursor-pointer"
                  aria-label="Close notification"
                >
                  <X className="h-4 w-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx.toast;
}
