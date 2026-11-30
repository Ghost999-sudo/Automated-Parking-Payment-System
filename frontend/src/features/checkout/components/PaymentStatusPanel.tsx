import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { ErrorState } from '@/components/common/ErrorState';
import type { PaymentResponse } from '@/features/dashboard/types';
import {
  humanizeStatus,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_TONES,
} from '@/features/dashboard/utils/status';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { paymentStatusMessage } from '@/features/payments/utils/paymentStatus';
import { AlertCircle, CheckCircle2, Clock3 } from 'lucide-react';

export interface PaymentStatusPanelProps {
  payment: PaymentResponse | null;
  refreshing: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function PaymentStatusPanel({
  payment,
  refreshing,
  errorMessage,
  onRetry,
}: PaymentStatusPanelProps) {
  if (errorMessage) {
    return (
      <Card title="Payment status" description="Backend-reported payment state.">
        <ErrorState
          title="Payment status unavailable"
          message={errorMessage}
          onRetry={onRetry}
          retryLabel="Retry payment status"
        />
      </Card>
    );
  }

  if (!payment) {
    return (
      <Card title="Payment status" description="No payment attempt has been recorded yet.">
        <p className="text-sm text-slate-600">
          Record cash or initiate M-Pesa to see backend payment status here.
        </p>
      </Card>
    );
  }

  const tone = PAYMENT_STATUS_TONES[payment.paymentStatus];
  const awaitingConfirmation =
    payment.paymentStatus === 'INITIATED' || payment.paymentStatus === 'PENDING';
  const bannerStyles = awaitingConfirmation
    ? 'bg-warning-50 text-warning-700'
    : tone === 'success'
      ? 'bg-success-50 text-success-700'
      : 'bg-danger-50 text-danger-700';
  const BannerIcon = awaitingConfirmation
    ? Clock3
    : tone === 'success'
      ? CheckCircle2
      : AlertCircle;

  return (
    <Card
      title="Payment status"
      description={refreshing ? 'Refreshing backend status…' : 'Backend-reported payment state.'}
      actions={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Badge tone={tone} dot>
            {humanizeStatus(payment.paymentStatus)}
          </Badge>
          {awaitingConfirmation && <Badge tone="warning">Awaiting backend confirmation</Badge>}
        </div>
      }
    >
      <p
        className={`mb-5 flex items-start gap-2 rounded-control px-4 py-3 text-sm ${bannerStyles}`}
      >
        <BannerIcon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{paymentStatusMessage(payment.paymentStatus)}</span>
      </p>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Detail label="Receipt" value={payment.receiptNumber} />
        <Detail label="Amount" value={formatCurrency(payment.amount, payment.currency)} />
        <Detail label="Method" value={PAYMENT_METHOD_LABELS[payment.paymentMethod]} />
        <Detail label="Provider reference" value={payment.providerReference ?? '—'} />
        <Detail label="Paid at" value={formatDateTime(payment.paidAt)} />
        <Detail label="Payment ID" value={`#${payment.paymentId}`} />
      </dl>
    </Card>
  );
}
