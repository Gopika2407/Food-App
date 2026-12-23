import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 ${
        fullScreen ? 'min-h-[60vh]' : 'py-12'
      }`}
    >
      <Loader2 className="h-8 w-8 animate-spin text-[#16A36A]" />
      <p className="text-sm font-medium text-[#51665C]">{label}</p>
    </div>
  );
}
