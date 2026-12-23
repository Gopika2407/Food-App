export default function Select({
  label,
  error,
  icon: Icon = null,
  children,
  className = '',
  containerClassName = '',
  ...props
}) {
  return (
    <div className={containerClassName}>
      {label && (
        <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#718078]" />
        )}
        <select
          className={`foodloop-input py-2.5 text-sm pr-3.5 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
