import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#16865B] text-white hover:bg-[#105C40] shadow-xs border border-transparent',
  secondary:
    'bg-[#E8F5EC] text-[#105C40] hover:bg-[#d8eee0] border border-[#16865B]/20',
  outline:
    'bg-white text-[#182B22] hover:bg-[#F7F9F6] border border-[#E4EAE5]',
  ghost:
    'bg-transparent text-[#718078] hover:bg-[#E8F5EC]/60 hover:text-[#182B22] border border-transparent',
  danger:
    'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200',
  dangerSolid:
    'bg-red-600 text-white hover:bg-red-700 border border-transparent',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3 text-sm rounded-xl gap-2',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon: Icon = null,
  className = '',
  type = 'button',
  ...props
}) {
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileTap={isDisabled ? undefined : { scale: 0.985 }}
      transition={{ duration: 0.1 }}
      className={`inline-flex items-center justify-center font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" />
      ) : null}
      {children}
    </motion.button>
  );
}
