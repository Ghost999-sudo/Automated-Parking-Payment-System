import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { humanizeStatus, SESSION_STATUS_TONES } from '@/features/dashboard/utils/status';
import { TicketDetail } from '@/features/tickets/components/TicketDetail';
import { TicketTokenField } from '@/features/tickets/components/TicketTokenField';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { Printer, QrCode, RotateCcw } from 'lucide-react';
import type { CheckInResponse } from '../types';
import { SectionHeading } from './SectionHeading';

export interface TicketCardProps {
  result: CheckInResponse;
  onPrint: () => void;
  onNewCheckIn: () => void;
}

export function TicketCard({ result, onPrint, onNewCheckIn }: TicketCardProps) {
  const { session, ticketToken, qrCodeDataUri } = result;

  return (
    <Card
      title={
        <SectionHeading marker={<QrCode aria-hidden="true" className="h-4 w-4" />}>
          QR parking ticket
        </SectionHeading>
      }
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
            leftIcon={<RotateCcw aria-hidden="true" className="h-4 w-4" />}
            onClick={onNewCheckIn}
          >
            Check in another
          </Button>
        </div>
      }
    >
      <div className="grid gap-6 md:grid-cols-[220px,minmax(0,1fr)]">
        <div className="flex flex-col items-center rounded-card border border-brand-100 bg-brand-50 p-4 print:border-border print:bg-white">
          <img
            src={qrCodeDataUri}
            alt={`QR ticket for ${session.plateNumber}`}
            width={320}
            height={320}
            className="h-48 w-48 rounded-control border border-border bg-white p-2 shadow-card print:h-40 print:w-40"
          />
          <Badge tone="success" dot className="mt-3">
            Backend-issued
          </Badge>
          <p className="mt-2 text-center text-xs text-slate-600">Scan this code at checkout.</p>
        </div>

        <div className="space-y-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            <TicketDetail label="Registration" value={session.plateNumber} />
            <TicketDetail label="Parking facility" value={session.lotName} />
            <TicketDetail label="Entry time" value={formatDateTime(session.entryTime)} />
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
            <TicketDetail
              label="Hourly rate"
              value={`${formatCurrency(session.hourlyRateSnapshot, session.currency)} / hour`}
            />
            <TicketDetail label="Grace period" value={`${session.gracePeriodSnapshot} min`} />
            <TicketDetail
              label="Billing increment"
              value={`${session.billingIncrementSnapshot} min`}
            />
            <TicketDetail label="Session ID" value={`#${session.sessionId}`} />
          </dl>

          <p className="rounded-control bg-surface-muted px-3 py-2 text-xs text-slate-600">
            Pricing values are snapshots recorded by the backend at check-in. Ticket-level status is
            not exposed by the backend, so the session status is shown instead.
          </p>
        </div>
      </div>

      <TicketTokenField token={ticketToken} className="mt-6 print:hidden" />
    </Card>
  );
}
