import type { ReactNode } from 'react';

export interface TicketDetailProps {
  label: string;
  value?: string;
  children?: ReactNode;
}

export function TicketDetail({ label, value, children }: TicketDetailProps) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{children ?? value ?? '—'}</dd>
    </div>
  );
}
