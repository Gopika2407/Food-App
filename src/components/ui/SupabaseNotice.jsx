import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabaseClient';

export default function SupabaseNotice() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-950">
      <div className="mx-auto flex max-w-7xl items-center gap-2.5 text-xs sm:text-sm">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
        <span>
          <strong>Supabase configuration required:</strong> Add{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          to <code className="font-mono text-xs">.env</code> and run the SQL migrations in{' '}
          <code className="font-mono text-xs">supabase/migrations/</code>.
        </span>
      </div>
    </div>
  );
}
