import { Card } from '@/components/common/Card';
import type { ReactNode } from 'react';

export interface TicketSectionCardProps {
  title: string;
  description: string;
  icon: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function TicketSectionCard({
  title,
  description,
  icon,
  actions,
  children,
}: TicketSectionCardProps) {
  return (
    <Card
      title={
        <span className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100"
          >
            {icon}
          </span>
          <span>{title}</span>
        </span>
      }
      description={description}
      actions={actions}
    >
      {children}
    </Card>
  );
}
