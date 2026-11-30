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
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { usePaymentStatus } from '../hooks/usePaymentStatus';
import { paymentStatusMessage } from '../utils/paymentStatus';
import { paymentHistoryMessage } from '../utils/errors';

const backLinkClassName =
  'inline-flex h-10 items-center justify-center gap-2 rounded-control px-4 text-sm font-semibold text-ink-800 transition-colors hover:bg-surface-muted';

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
  const detailSectionError = payment.error
    ? new Error(paymentHistoryMessage(payment.error, 'The payment record could not be loaded.'))
    : undefined;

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

      <Link to="/payments" className={backLinkClassName}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to payments
      </Link>

      <DashboardSection
        title="Payment information"
        description={
          payment.isFetching && data
            ? 'Refreshing backend status…'
            : 'Backend-reported payment state.'
        }
        loading={payment.isLoading}
        error={detailSectionError}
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

      {!validId && (
        <Card title="Invalid payment link" className="border-brand-100">
          <p role="alert" className="text-sm text-slate-600">
            That payment link is not valid. Use the payment history to open a valid record.
          </p>
        </Card>
      )}
    </div>
  );
}
