import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageTransition } from '../components/motion/MotionPrimitives';

export default function NotFoundPage() {
  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-extrabold uppercase tracking-widest text-[#16865B]">404</p>
        <h1 className="mt-2 text-3xl font-extrabold text-[#182B22]">Page Not Found</h1>
        <p className="mt-2 text-sm text-[#718078]">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#16865B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#105C40] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>
    </PageTransition>
  );
}
