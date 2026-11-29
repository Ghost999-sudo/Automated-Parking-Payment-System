import { Card } from '@/components/common/Card';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted px-4">
      <div className="w-full max-w-md">
        <Card>
          <div className="text-center">
            <p className="text-sm font-semibold text-brand-700">404</p>
            <h1 className="mt-2 text-2xl font-semibold text-ink-950">Page not found</h1>
            <p className="mt-2 text-sm text-slate-500">The page you requested does not exist.</p>
            <Link
              to="/"
              className="mt-6 inline-flex items-center justify-center rounded-control bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Return home
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
