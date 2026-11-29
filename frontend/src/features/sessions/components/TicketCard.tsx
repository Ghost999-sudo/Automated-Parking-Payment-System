import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { humanizeStatus, SESSION_STATUS_TONES } from '@/features/dashboard/utils/status';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { Eye, EyeOff, Printer, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { maskTicketToken } from '@/features/tickets/utils/ticketToken';
import type { CheckInResponse } from '../types';

export interface TicketCardProps {
  result: CheckInResponse;
  onPrint: () => void;
  onNewCheckIn: () => void;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function TicketCard({ result, onPrint, onNewCheckIn }: TicketCardProps) {
  const [tokenVisible, setTokenVisible] = useState(false);
  const { session, ticketToken, qrCodeDataUri } = result;

  return (
    <Card
      title="QR parking ticket"
      description="Issued by the backend during check-in. The QR code is the ticket credential."
      className="print:border-slate-300 print:shadow-none"
      actions={
        <div className="print:hidden">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer aria-hidden="true" className="h-4 w-4" />}
            onClick={onPrint}
          >
            Print ticket
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="ml-2"
            leftIcon={<RotateCcw aria-hidden="true" className="h-4 w-4" />}
            onClick={onNewCheckIn}
          >
            Check in another
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 md:grid-cols-[220px,minmax(0,1fr)]">
        <div className="flex flex-col items-center">
          <img
            src={qrCodeDataUri}
            alt={`QR ticket for ${session.plateNumber}`}
            width={320}
            height={320}
            className="h-48 w-48 rounded-control border border-border bg-white p-2 print:h-40 print:w-40"
          />
          <p className="mt-3 text-center text-xs text-slate-500">Scan this code at checkout.</p>
        </div>

        <div className="space-y-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            <Detail label="Registration" value={session.plateNumber} />
            <Detail label="Parking facility" value={session.lotName} />
            <Detail label="Entry time" value={formatDateTime(session.entryTime)} />
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Session status
              </dt>
              <dd className="mt-1">
                <Badge tone={SESSION_STATUS_TONES[session.status]} dot>
                  {humanizeStatus(session.status)}
                </Badge>
              </dd>
            </div>
            <Detail
              label="Hourly rate"
              value={`${formatCurrency(session.hourlyRateSnapshot, session.currency)} / hour`}
            />
            <Detail label="Grace period" value={`${session.gracePeriodSnapshot} min`} />
            <Detail label="Billing increment" value={`${session.billingIncrementSnapshot} min`} />
            <Detail label="Session ID" value={`#${session.sessionId}`} />
          </dl>

          <p className="rounded-control bg-surface-muted px-3 py-2 text-xs text-slate-600">
            Pricing values are snapshots recorded by the backend at check-in. Ticket-level status is
            not exposed by the backend, so the session status is shown instead.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-control border border-border bg-surface-muted p-3 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-ink-800">
            Ticket token · sensitive bearer credential
          </p>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={
              tokenVisible ? (
                <EyeOff aria-hidden="true" className="h-4 w-4" />
              ) : (
                <Eye aria-hidden="true" className="h-4 w-4" />
              )
            }
            onClick={() => setTokenVisible((current) => !current)}
          >
            {tokenVisible ? 'Hide token' : 'Reveal token'}
          </Button>
        </div>
        <p className="mt-2 break-all font-mono text-xs text-slate-700">
          {tokenVisible ? ticketToken : maskTicketToken(ticketToken)}
        </p>
      </div>
    </Card>
  );
}
