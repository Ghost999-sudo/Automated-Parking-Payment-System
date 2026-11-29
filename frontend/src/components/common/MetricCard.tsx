import type { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

export type MetricTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  icon?: LucideIcon;
  tone?: MetricTone;
}

const toneStyles: Record<MetricTone, string> = {
  neutral: 'bg-brand-50 text-brand-700',
  info: 'bg-info-50 text-info-700',
  success: 'bg-success-50 text-success-700',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-700',
};

export function MetricCard({ label, value, hint, icon: Icon, tone = 'neutral' }: MetricCardProps) {
  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-ink-950">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <span
            aria-hidden="true"
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-control',
              toneStyles[tone],
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
    </div>
  );
}
