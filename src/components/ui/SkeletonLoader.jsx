export function SkeletonBox({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-[#E4EAE5]/75 ${className}`}
      aria-hidden="true"
    />
  );
}

export default function SkeletonLoader({ variant = 'dashboard', count = 4 }) {
  if (variant === 'cards') {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }).map((_, idx) => (
          <div key={idx} className="foodloop-card overflow-hidden">
            <SkeletonBox className="aspect-[16/10] w-full rounded-none" />
            <div className="p-5 space-y-3">
              <SkeletonBox className="h-5 w-3/4" />
              <SkeletonBox className="h-3.5 w-1/2" />
              <SkeletonBox className="h-3.5 w-full" />
              <div className="pt-2 flex justify-between">
                <SkeletonBox className="h-4 w-24" />
                <SkeletonBox className="h-4 w-20" />
              </div>
              <SkeletonBox className="h-10 w-full mt-2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="foodloop-card p-5 space-y-3">
        <SkeletonBox className="h-9 w-full" />
        {Array.from({ length: count }).map((_, idx) => (
          <SkeletonBox key={idx} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="foodloop-card p-5 space-y-3">
            <SkeletonBox className="h-4 w-28" />
            <SkeletonBox className="h-8 w-16" />
            <SkeletonBox className="h-3 w-32" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="foodloop-card p-5">
          <SkeletonBox className="h-64 w-full" />
        </div>
        <div className="foodloop-card p-5 space-y-3">
          <SkeletonBox className="h-14 w-full" />
          <SkeletonBox className="h-14 w-full" />
          <SkeletonBox className="h-14 w-full" />
        </div>
      </div>
    </div>
  );
}
