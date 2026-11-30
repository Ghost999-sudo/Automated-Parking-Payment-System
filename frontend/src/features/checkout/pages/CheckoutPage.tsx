import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { paymentColumns } from '@/features/dashboard/components/dashboardColumns';
import {
  humanizeStatus,
  PAYMENT_STATUS_TONES,
  SESSION_STATUS_TONES,
} from '@/features/dashboard/utils/status';
import type { PaymentResponse } from '@/features/dashboard/types';
import { isPaymentConfirmed, createIdempotencyKey } from '@/features/payments/utils/paymentStatus';
import { usePaymentStatus } from '@/features/payments/hooks/usePaymentStatus';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { ArrowRight, CheckCircle2, ScanLine } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FeeBreakdown } from '../components/FeeBreakdown';
import { PaymentMethodPicker } from '../components/PaymentMethodPicker';
import { PaymentStatusPanel } from '../components/PaymentStatusPanel';
import { useCheckoutPayment } from '../hooks/useCheckoutPayment';
import { useCheckoutQuote } from '../hooks/useCheckoutQuote';
import { useCheckoutSession } from '../hooks/useCheckoutSession';
import { useCompleteSession } from '../hooks/useCompleteSession';
import { useOutstanding } from '../hooks/useOutstanding';
import { useSessionPayments } from '../hooks/useSessionPayments';
import { useTicketLookup } from '../hooks/useTicketLookup';
import type { CheckoutQuoteResponse } from '../types';
import { checkoutServerMessage } from '../utils/errors';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const [ticketToken, setTicketToken] = useState('');
  const [manualSessionId, setManualSessionId] = useState('');
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [quote, setQuote] = useState<CheckoutQuoteResponse | null>(null);
  const [lastPayment, setLastPayment] = useState<PaymentResponse | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);

  const ticketLookup = useTicketLookup();
  const checkoutSession = useCheckoutSession(sessionId);
  const session = checkoutSession.data;
  const isOpenSession = session?.status === 'ACTIVE' || session?.status === 'AWAITING_PAYMENT';

  const quotes = useCheckoutQuote(sessionId, isOpenSession);
  const outstanding = useOutstanding(sessionId, quote !== null);
  const sessionPayments = useSessionPayments(sessionId);
  const paymentStatus = usePaymentStatus(lastPayment?.paymentId ?? null);
  const payments = useCheckoutPayment();
  const completion = useCompleteSession();

  const currentPayment = paymentStatus.data ?? lastPayment;
  const outstandingAmount = outstanding.data?.outstandingAmount ?? null;
  const fullyPaid = outstandingAmount !== null && outstandingAmount <= 0;
  const confirmed = currentPayment ? isPaymentConfirmed(currentPayment.paymentStatus) : false;

  const selectSession = (id: number) => {
    setSessionId(id);
    setQuote(null);
    setLastPayment(null);
    setIdempotencyKey(null);
    setLookupError(null);
    setTicketToken('');
    setManualSessionId('');
  };

  const handleTicketSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = ticketToken.trim();
    if (!value) {
      setLookupError('Enter the token from a backend-issued QR ticket.');
      return;
    }

    setLookupError(null);
    ticketLookup.lookup.mutate(value, {
      onSuccess: (result) => selectSession(result.sessionId),
    });
  };

  const handleManualSessionSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = Number(manualSessionId.trim());
    if (!Number.isInteger(id) || id <= 0) {
      setLookupError('Enter a positive backend session ID.');
      return;
    }

    selectSession(id);
  };

  const handleQuote = () => {
    if (sessionId === null) return;
    quotes.quote.mutate(sessionId, { onSuccess: setQuote });
  };

  const handleCash = () => {
    if (sessionId === null) return;
    payments.recordCash.mutate(sessionId, {
      onSuccess: (payment) => {
        setLastPayment(payment);
        setIdempotencyKey(null);
      },
    });
  };

  const handleMpesa = (phoneNumber: string) => {
    if (sessionId === null) return;
    const key = idempotencyKey ?? createIdempotencyKey(sessionId);
    setIdempotencyKey(key);
    payments.initiateMpesa.mutate(
      { sessionId, phoneNumber, idempotencyKey: key },
      {
        onSuccess: (payment) => {
          setLastPayment(payment);
          if (payment.paymentStatus === 'FAILED') setIdempotencyKey(null);
        },
        onError: () => setIdempotencyKey(null),
      },
    );
  };

  const handleComplete = () => {
    if (sessionId === null) return;
    completion.complete.mutate(sessionId, {
      onSuccess: () => {
        setQuote(null);
        setLastPayment(null);
        void checkoutSession.session.refetch();
      },
    });
  };

  const ticketErrorMessage = lookupError
    ? lookupError
    : ticketLookup.lookup.error
      ? checkoutServerMessage(ticketLookup.lookup.error, 'The ticket could not be validated.')
      : null;
  const quoteErrorMessage = quotes.quote.error
    ? checkoutServerMessage(quotes.quote.error, 'The checkout quote could not be created.')
    : null;
  const estimateErrorMessage = quotes.estimate.error
    ? checkoutServerMessage(quotes.estimate.error, 'The fee estimate could not be loaded.')
    : null;
  const outstandingErrorMessage = outstanding.error
    ? checkoutServerMessage(outstanding.error, 'The outstanding balance could not be loaded.')
    : null;
  const paymentAttemptsErrorMessage = sessionPayments.payments.error
    ? checkoutServerMessage(sessionPayments.payments.error, 'Payment attempts could not be loaded.')
    : null;
  const paymentErrorMessage =
    payments.recordCash.error || payments.initiateMpesa.error
      ? checkoutServerMessage(
          payments.recordCash.error ?? payments.initiateMpesa.error,
          'The payment could not be processed.',
        )
      : null;
  const completionErrorMessage = completion.complete.error
    ? checkoutServerMessage(completion.complete.error, 'The session could not be completed.')
    : null;

  const paymentDisabledReason = !session
    ? 'Load a session first.'
    : !isOpenSession
      ? `This session is ${humanizeStatus(session.status)}; no further payment is accepted.`
      : !quote
        ? 'Create a backend checkout quote before recording payment.'
        : fullyPaid
          ? 'The backend reports this session as fully paid.'
          : null;

  const completionDisabledReason = !session
    ? 'Load a session first.'
    : session.status !== 'AWAITING_PAYMENT'
      ? 'The session must be awaiting payment before it can be completed.'
      : !fullyPaid
        ? 'A successful payment covering the quoted fee is still required.'
        : !confirmed
          ? 'The latest payment is not confirmed as successful.'
          : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Parking operations"
        title="Checkout"
        description="Validate a ticket or enter a session ID, create the backend quote, record payment and complete the session."
        actions={
          <Button
            variant="secondary"
            rightIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
            onClick={() => navigate('/tickets')}
          >
            Tickets
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Card
          title="1. Find a session"
          description="Ticket validation and session lookup are both performed by the backend."
        >
          <form className="space-y-4" onSubmit={handleTicketSubmit} noValidate>
            <Input
              label="QR ticket token"
              value={ticketToken}
              onChange={(event) => {
                setTicketToken(event.target.value);
                setLookupError(null);
              }}
              placeholder="Paste a backend-issued ticket token"
              autoComplete="off"
              spellCheck={false}
              maxLength={500}
              required
            />
            <Button
              type="submit"
              loading={ticketLookup.lookup.isPending}
              leftIcon={<ScanLine aria-hidden="true" className="h-4 w-4" />}
            >
              Find ticket
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-border" />
            OR
            <span className="h-px flex-1 bg-border" />
          </div>

          <form className="space-y-4" onSubmit={handleManualSessionSubmit} noValidate>
            <Input
              label="Session ID"
              type="number"
              min={1}
              step={1}
              value={manualSessionId}
              onChange={(event) => {
                setManualSessionId(event.target.value);
                setLookupError(null);
              }}
              placeholder="Enter an existing session ID"
              required
            />
            <Button type="submit" variant="secondary">
              Load session
            </Button>
          </form>

          {ticketErrorMessage && (
            <p
              role="alert"
              className="mt-4 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
            >
              {ticketErrorMessage}
            </p>
          )}
        </Card>

        <DashboardSection
          title="Session"
          description="Backend session record used for checkout."
          loading={checkoutSession.session.isLoading}
          error={checkoutSession.session.error}
          onRetry={() => void checkoutSession.session.refetch()}
          empty={checkoutSession.session.isSuccess && !session}
          emptyTitle="No session loaded"
          emptyMessage="Validate a ticket or enter a session ID to begin checkout."
          skeletonRows={4}
        >
          {session && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={SESSION_STATUS_TONES[session.status]} dot>
                  {humanizeStatus(session.status)}
                </Badge>
                <span className="text-xs text-slate-500">Session #{session.sessionId}</span>
              </div>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Detail label="Registration" value={session.plateNumber} />
                <Detail label="Parking facility" value={session.lotName} />
                <Detail label="Entry time" value={formatDateTime(session.entryTime)} />
                <Detail label="Exit time" value={formatDateTime(session.exitTime)} />
                <Detail
                  label="Stored fee"
                  value={formatCurrency(session.calculatedFee, session.currency)}
                />
                <Detail label="Currency" value={session.currency} />
              </dl>
            </div>
          )}
        </DashboardSection>
      </div>

      {session && isOpenSession && (
        <Card
          title="2. Create checkout quote"
          description="This staff action recalculates the fee and moves the session to awaiting payment."
        >
          {quoteErrorMessage && (
            <p
              role="alert"
              className="mb-4 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
            >
              {quoteErrorMessage}
            </p>
          )}
          {session.status === 'AWAITING_PAYMENT' && (
            <p className="mb-4 rounded-control bg-warning-50 px-4 py-3 text-sm text-warning-700">
              This session is already awaiting payment. Re-quoting replaces the stored fee with a
              new calculation at the current time.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              loading={quotes.quote.isPending}
              disabled={fullyPaid}
              onClick={handleQuote}
            >
              {session.status === 'AWAITING_PAYMENT' ? 'Refresh quote' : 'Start checkout quote'}
            </Button>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500">
                A read-only estimate from the same backend calculator is shown before quoting:{' '}
                <span className="font-semibold text-ink-900">
                  {quotes.estimate.isSuccess
                    ? formatCurrency(quotes.estimate.data.quotedFee, quotes.estimate.data.currency)
                    : quotes.estimate.isLoading
                      ? 'loading…'
                      : estimateErrorMessage
                        ? 'not loaded'
                        : 'unavailable'}
                </span>
                .
              </p>
              {estimateErrorMessage && (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <p role="alert" className="text-xs text-danger-700">
                    {estimateErrorMessage}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={quotes.estimate.isFetching && !quotes.estimate.isLoading}
                    onClick={() => void quotes.estimate.refetch()}
                  >
                    Retry estimate
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Card>
      )}

      {quote && (
        <div className="space-y-6">
          <FeeBreakdown
            quote={quote}
            outstanding={outstanding.data}
            outstandingLoading={outstanding.isLoading}
            outstandingErrorMessage={outstandingErrorMessage}
            onOutstandingRetry={() => void outstanding.refetch()}
          />

          <PaymentMethodPicker
            currency={quote.currency}
            outstanding={outstandingAmount}
            disabled={paymentDisabledReason !== null}
            disabledReason={paymentDisabledReason ?? undefined}
            cashPending={payments.recordCash.isPending}
            mpesaPending={payments.initiateMpesa.isPending}
            error={paymentErrorMessage}
            onRecordCash={handleCash}
            onInitiateMpesa={handleMpesa}
          />

          <PaymentStatusPanel
            payment={currentPayment}
            refreshing={paymentStatus.isFetching && !paymentStatus.isLoading}
          />

          <Card
            title="4. Complete session"
            description="Completion is enforced by the backend after successful payment coverage."
          >
            {completionErrorMessage && (
              <p
                role="alert"
                className="mb-4 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
              >
                {completionErrorMessage}
              </p>
            )}
            {session?.status === 'COMPLETED' ? (
              <div className="flex flex-wrap items-center gap-3">
                <Badge tone="success" dot>
                  Completed
                </Badge>
                <p className="text-sm text-slate-600">
                  Exit time {formatDateTime(session.exitTime)}
                </p>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  loading={completion.complete.isPending}
                  disabled={completionDisabledReason !== null}
                  leftIcon={<CheckCircle2 aria-hidden="true" className="h-4 w-4" />}
                  onClick={handleComplete}
                >
                  Complete session
                </Button>
                {completionDisabledReason && (
                  <p className="text-xs text-slate-600">{completionDisabledReason}</p>
                )}
              </div>
            )}
          </Card>

          <Card title="Payment attempts" description="Backend payment records for this session.">
            {paymentAttemptsErrorMessage && (
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <p role="alert" className="text-sm text-danger-700">
                  {paymentAttemptsErrorMessage}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={sessionPayments.payments.isFetching}
                  onClick={() => void sessionPayments.payments.refetch()}
                >
                  Retry payment history
                </Button>
              </div>
            )}
            <DataTable
              columns={paymentColumns}
              data={sessionPayments.items}
              getRowId={(row) => row.paymentId}
              caption="Checkout payment attempts"
              loading={sessionPayments.payments.isLoading}
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                loading={paymentStatus.isFetching}
                onClick={() =>
                  void Promise.all([
                    paymentStatus.refetch(),
                    sessionPayments.payments.refetch(),
                    outstanding.refetch(),
                  ])
                }
              >
                Refresh payment status
              </Button>
              {currentPayment && (
                <Badge tone={PAYMENT_STATUS_TONES[currentPayment.paymentStatus]} dot>
                  {humanizeStatus(currentPayment.paymentStatus)}
                </Badge>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
