import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import type { PaymentResponse } from '@/features/dashboard/types';
import {
  humanizeStatus,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_TONES,
} from '@/features/dashboard/utils/status';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { paymentStatusMessage } from '@/features/payments/utils/paymentStatus';

export interface PaymentStatusPanelProps {
  payment: PaymentResponse | null;
  refreshing: boolean;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function PaymentStatusPanel({ payment, refreshing }: PaymentStatusPanelProps) {
  if (!payment) {
    return (
      <Card title="Payment status" description="No payment attempt has been recorded yet.">
        <p className="text-sm text-slate-600">
          Record cash or initiate M-Pesa to see backend payment status here.
        </p>
      </Card>
    );
  }

  return (
    <Card
      title="Payment status"
      description={refreshing ? 'Refreshing backend status…' : 'Backend-reported payment state.'}
      actions={
        <Badge tone={PAYMENT_STATUS_TONES[payment.paymentStatus]} dot>
          {humanizeStatus(payment.paymentStatus)}
        </Badge>
      }
    >
      <p className="mb-5 rounded-control bg-surface-muted px-4 py-3 text-sm text-slate-700">
        {paymentStatusMessage(payment.paymentStatus)}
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
