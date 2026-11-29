import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import type { ReactNode } from 'react';

export interface DashboardSectionProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  empty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  skeletonRows?: number;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'This information could not be loaded. Please try again.';
}

export function DashboardSection({
  title,
  description,
  actions,
  loading,
  error,
  onRetry,
  empty = false,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'No backend records are available for this view.',
  skeletonRows = 3,
  children,
  className,
  bodyClassName,
}: DashboardSectionProps) {
  return (
    <Card
      title={title}
      description={description}
      actions={actions}
      className={className}
      bodyClassName={bodyClassName}
    >
      {error ? (
        <ErrorState message={errorMessage(error)} onRetry={onRetry} />
      ) : loading ? (
        <div className="space-y-3" aria-busy="true" aria-live="polite">
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full" />
          ))}
        </div>
      ) : empty ? (
        <EmptyState title={emptyTitle} description={emptyMessage} />
      ) : (
        children
      )}
    </Card>
  );
}
