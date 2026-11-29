import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}

const toneStyles: Record<BadgeTone, { badge: string; dot: string }> = {
  neutral: {
    badge: 'bg-surface-muted text-ink-800',
    dot: 'bg-ink-800',
  },
  success: {
    badge: 'bg-success-50 text-success-700',
    dot: 'bg-success-600',
  },
  warning: {
    badge: 'bg-warning-50 text-warning-700',
    dot: 'bg-warning-600',
  },
  danger: {
    badge: 'bg-danger-50 text-danger-700',
    dot: 'bg-danger-600',
  },
  info: {
    badge: 'bg-info-50 text-info-700',
    dot: 'bg-info-600',
  },
};

export function Badge({
  tone = 'neutral',
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        toneStyles[tone].badge,
        className,
      )}
      {...props}
    >
      {dot && (
        <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', toneStyles[tone].dot)} />
      )}
      <span>{children}</span>
    </span>
  );
}
