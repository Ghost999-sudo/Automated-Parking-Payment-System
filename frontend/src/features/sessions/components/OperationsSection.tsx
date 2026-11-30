import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { apiErrorMessage } from '@/lib/api/errors';
import type { ReactNode } from 'react';

export interface StateBoundaryProps {
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  empty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  skeletonRows?: number;
  className?: string;
  children: ReactNode;
}

export function StateBoundary({
  loading,
  error,
  onRetry,
  empty = false,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'No backend records are available for this view.',
  skeletonRows = 3,
  className,
  children,
}: StateBoundaryProps) {
  return (
    <div className={className}>
      {error ? (
        <ErrorState
          message={apiErrorMessage(
            error,
            'This information could not be loaded. Please try again.',
          )}
          onRetry={onRetry}
        />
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
    </div>
  );
}

export interface OperationsSectionProps extends StateBoundaryProps {
  title: ReactNode;
  description?: string;
  actions?: ReactNode;
  bodyClassName?: string;
}

export function OperationsSection({
  title,
  description,
  actions,
  bodyClassName,
  className,
  ...stateProps
}: OperationsSectionProps) {
  return (
    <Card title={title} description={description} actions={actions} bodyClassName={bodyClassName}>
      <StateBoundary className={className} {...stateProps} />
    </Card>
  );
}
