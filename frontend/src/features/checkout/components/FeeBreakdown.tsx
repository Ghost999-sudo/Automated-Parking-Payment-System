import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { humanizeStatus, SESSION_STATUS_TONES } from '@/features/dashboard/utils/status';
import { Badge } from '@/components/common/Badge';
import { formatCount, formatCurrency, formatDateTime } from '@/lib/format';
import type { CheckoutQuoteResponse, OutstandingPaymentResponse } from '../types';

export interface FeeBreakdownProps {
  quote: CheckoutQuoteResponse;
  outstanding: OutstandingPaymentResponse | null | undefined;
  outstandingLoading?: boolean;
  outstandingErrorMessage?: string | null;
  onOutstandingRetry?: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border py-2 last:border-b-0">
      <dt className="text-sm text-slate-600">{label}</dt>
      <dd className="text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function FeeBreakdown({
  quote,
  outstanding,
  outstandingLoading = false,
  outstandingErrorMessage,
  onOutstandingRetry,
}: FeeBreakdownProps) {
  return (
    <Card
      title="Backend fee breakdown"
      description={`Calculated at ${formatDateTime(quote.quotedAt)} using the session pricing snapshot.`}
      actions={
        <Badge tone={SESSION_STATUS_TONES[quote.sessionStatus]} dot>
          {humanizeStatus(quote.sessionStatus)}
        </Badge>
      }
    >
      <dl>
        <Row label="Entry time" value={formatDateTime(quote.entryTime)} />
        <Row label="Quote time" value={formatDateTime(quote.quotedAt)} />
        <Row label="Total duration" value={`${formatCount(quote.totalMinutes)} min`} />
        <Row label="Grace period" value={`${formatCount(quote.gracePeriodMinutes)} min`} />
        <Row label="Billable duration" value={`${formatCount(quote.billableMinutes)} min`} />
        <Row
          label="Billing increment"
          value={`${formatCount(quote.billingIncrementMinutes)} min`}
        />
        <Row label="Billable units" value={formatCount(quote.billableUnits)} />
        <Row label="Hourly rate" value={formatCurrency(quote.hourlyRate, quote.currency)} />
        <Row label="Quoted fee" value={`${formatCurrency(quote.quotedFee, quote.currency)}`} />
      </dl>

      <div className="mt-4 rounded-control bg-surface-muted px-4 py-3">
        {outstandingLoading ? (
          <p className="text-sm text-slate-600">Loading backend outstanding balance…</p>
        ) : outstandingErrorMessage ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-danger-700">
              {outstandingErrorMessage}
            </p>
            {onOutstandingRetry && (
              <Button variant="secondary" size="sm" onClick={onOutstandingRetry}>
                Retry balance
              </Button>
            )}
          </div>
        ) : outstanding ? (
          <dl className="grid gap-2 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Quoted
              </dt>
              <dd className="text-sm font-semibold text-ink-900">
                {formatCurrency(outstanding.quotedFee, quote.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Paid</dt>
              <dd className="text-sm font-semibold text-ink-900">
                {formatCurrency(outstanding.paidAmount, quote.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Outstanding
              </dt>
              <dd className="text-sm font-semibold text-ink-900">
                {formatCurrency(outstanding.outstandingAmount, quote.currency)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-slate-600">
            The backend payment report has no outstanding record for this session yet.
          </p>
        )}
      </div>
    </Card>
  );
}
