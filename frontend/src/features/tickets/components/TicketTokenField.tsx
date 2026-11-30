import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { cn } from '@/utils/cn';
import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { maskTicketToken } from '../utils/ticketToken';

export interface TicketTokenFieldProps {
  token: string;
  label?: string;
  className?: string;
}

export function TicketTokenField({
  token,
  label = 'Ticket token',
  className,
}: TicketTokenFieldProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
  }, [token]);

  return (
    <div className={cn('rounded-control border border-border bg-surface-muted p-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="warning">Sensitive</Badge>
          <p className="text-xs font-semibold text-ink-800">{label} · bearer credential</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          leftIcon={
            visible ? (
              <EyeOff aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Eye aria-hidden="true" className="h-4 w-4" />
            )
          }
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? 'Hide token' : 'Reveal token'}
        </Button>
      </div>
      <p className="mt-2 break-all font-mono text-xs text-slate-700">
        {visible ? token : maskTicketToken(token)}
      </p>
    </div>
  );
}
