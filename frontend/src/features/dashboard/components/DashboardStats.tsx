import { ErrorState } from '@/components/common/ErrorState';
import { MetricCard, type MetricTone } from '@/components/common/MetricCard';
import { Skeleton } from '@/components/common/Skeleton';
import type { LucideIcon } from 'lucide-react';

export interface DashboardStat {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: MetricTone;
}

export interface DashboardStatsProps {
  stats: DashboardStat[];
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function DashboardStats({ stats, loading, error, onRetry }: DashboardStatsProps) {
  if (error) {
    return (
      <div className="rounded-card border border-border bg-surface shadow-card">
        <ErrorState
          message="Summary figures could not be loaded. Please try again."
          onRetry={onRetry}
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true" aria-live="polite">
        {Array.from({ length: Math.max(stats.length, 4) }).map((_, index) => (
          <Skeleton key={index} className="h-28 w-full rounded-card" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <MetricCard
          key={stat.label}
          label={stat.label}
          value={stat.value}
          hint={stat.hint}
          icon={stat.icon}
          tone={stat.tone}
        />
      ))}
    </div>
  );
}
