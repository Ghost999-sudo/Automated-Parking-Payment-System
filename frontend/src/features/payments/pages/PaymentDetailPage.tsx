import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_TONES,
  humanizeStatus,
} from '@/features/dashboard/utils/status';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { RefreshCw } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { usePaymentStatus } from '../hooks/usePaymentStatus';
import { paymentStatusMessage } from '../utils/paymentStatus';
import { paymentHistoryMessage } from '../utils/errors';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-0 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900 sm:col-span-2 sm:mt-0">{value}</dd>
    </div>
  );
}

export function PaymentDetailPage() {
  const { id } = useParams();
  const paymentId = Number(id);
  const validId = Number.isInteger(paymentId) && paymentId > 0 ? paymentId : null;
  const payment = usePaymentStatus(validId);
  const data = payment.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Payment record"
        title={data ? `Payment ${data.receiptNumber}` : 'Payment details'}
        description="Status and identifiers returned by the backend payment record."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            loading={payment.isFetching && !payment.isLoading}
            onClick={() => void payment.refetch()}
          >
            Refresh
          </Button>
        }
      />

      <Button variant="ghost" onClick={() => window.history.back()}>
        Back to payments
      </Button>

      <DashboardSection
        title="Payment information"
        description={
          payment.isFetching && data
            ? 'Refreshing backend status…'
            : 'Backend-reported payment state.'
        }
        loading={payment.isLoading}
        error={payment.error}
        onRetry={() => void payment.refetch()}
        empty={payment.isSuccess && !data}
      >
        {data && (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-3">
              <Badge tone={PAYMENT_STATUS_TONES[data.paymentStatus]} dot>
                {humanizeStatus(data.paymentStatus)}
              </Badge>
              <p className="text-sm text-slate-600">{paymentStatusMessage(data.paymentStatus)}</p>
            </div>
            <dl>
              <DetailRow label="Receipt number" value={data.receiptNumber} />
              <DetailRow label="Payment ID" value={`#${data.paymentId}`} />
              <DetailRow label="Session ID" value={`#${data.sessionId}`} />
              <DetailRow label="Initiated by" value={`User #${data.initiatedBy}`} />
              <DetailRow label="Amount" value={formatCurrency(data.amount, data.currency)} />
              <DetailRow label="Method" value={PAYMENT_METHOD_LABELS[data.paymentMethod]} />
              <DetailRow
                label="Provider reference"
                value={data.providerReference ?? 'Not provided by the backend'}
              />
              <DetailRow label="Paid at" value={formatDateTime(data.paidAt)} />
              <DetailRow label="Created at" value={formatDateTime(data.createdAt)} />
              <DetailRow label="Updated at" value={formatDateTime(data.updatedAt)} />
            </dl>
          </>
        )}
      </DashboardSection>

      {payment.error && (
        <Card title="Backend message">
          <p role="alert" className="text-sm text-danger-700">
            {paymentHistoryMessage(payment.error, 'The payment record could not be loaded.')}
          </p>
        </Card>
      )}

      {!validId && (
        <Card title="Invalid payment link">
          <p className="text-sm text-slate-600">That payment link is not valid.</p>
        </Card>
      )}
    </div>
  );
}
