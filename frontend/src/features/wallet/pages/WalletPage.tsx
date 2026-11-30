import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { DashboardStats } from '@/features/dashboard/components/DashboardStats';
import {
  sessionColumns,
  walletTransactionColumns,
} from '@/features/dashboard/components/dashboardColumns';
import { humanizeStatus } from '@/features/dashboard/utils/status';
import type { ParkingSessionResponse } from '@/features/dashboard/types';
import { paymentService } from '@/features/payments/services/paymentService';
import { sessionService } from '@/features/sessions/services/sessionService';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatCount, formatCurrency, formatDateTime } from '@/lib/format';
import { Clock3, Receipt, RefreshCw, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useWallet } from '../hooks/useWallet';
import { useWalletDeposit } from '../hooks/useWalletDeposit';
import { useWalletTransactions } from '../hooks/useWalletTransactions';
import type { DepositResponse } from '../types';
import { WALLET_PAGE_SIZE, WALLET_SORT } from '../types';
import { walletServerMessage } from '../utils/errors';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 break-all text-sm font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

export function WalletPage() {
  const queryClient = useQueryClient();
  const wallet = useWallet();
  const [page, setPage] = useState(0);
  const { transactions, items } = useWalletTransactions({
    page,
    size: WALLET_PAGE_SIZE,
    sort: WALLET_SORT,
  });

  const [amountInput, setAmountInput] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [depositError, setDepositError] = useState<string | null>(null);
  const [lastDeposit, setLastDeposit] = useState<DepositResponse | null>(null);
  const deposit = useWalletDeposit();

  const [paidSessionIds, setPaidSessionIds] = useState<number[]>([]);

  const activeSessions = useQuery({
    queryKey: ['sessions', 'active', 'wallet'],
    queryFn: () => sessionService.listActive({ page: 0, size: 200, sort: 'entryTime,DESC' }),
  });
  const awaitingPayment = (activeSessions.data?.items ?? []).filter(
    (session) => session.status === 'AWAITING_PAYMENT',
  );

  const walletPayment = useMutation({
    mutationFn: (sessionId: number) => paymentService.payWithWallet({ sessionId }),
    onSuccess: async (_payment, sessionId) => {
      setPaidSessionIds((current) => [...new Set([...current, sessionId])]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['wallet'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['sessions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  const handleDeposit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedAmount = amountInput.trim();

    if (!/^\d+(\.\d{1,2})?$/.test(normalizedAmount) || Number(normalizedAmount) <= 0) {
      setDepositError('Enter a positive amount with at most two decimal places.');
      return;
    }
    if (!phoneNumber.trim()) {
      setDepositError('Enter the M-Pesa phone number for the STK prompt.');
      return;
    }

    setDepositError(null);
    deposit.mutate(
      { amount: Number(normalizedAmount), phoneNumber: phoneNumber.trim() },
      { onSuccess: setLastDeposit },
    );
  };

  const refreshConfirmed = () => {
    void Promise.all([wallet.refetch(), transactions.refetch()]);
  };

  const refreshAll = () => {
    void Promise.all([wallet.refetch(), transactions.refetch(), activeSessions.refetch()]);
  };

  const payableColumns: DataTableColumn<ParkingSessionResponse>[] = [
    ...sessionColumns,
    {
      id: 'actions',
      header: 'Actions',
      cell: (row) => {
        const alreadyPaid = paidSessionIds.includes(row.sessionId);
        return (
          <Button
            size="sm"
            variant="secondary"
            loading={walletPayment.isPending && walletPayment.variables === row.sessionId}
            disabled={walletPayment.isPending || alreadyPaid}
            onClick={() => walletPayment.mutate(row.sessionId)}
          >
            {alreadyPaid ? 'Paid' : 'Pay from wallet'}
          </Button>
        );
      },
    },
  ];

  const walletSectionError = wallet.error
    ? new Error(walletServerMessage(wallet.error, 'The wallet could not be loaded.'))
    : undefined;
  const depositErrorMessage =
    depositError ??
    (deposit.error
      ? walletServerMessage(deposit.error, 'The deposit could not be initiated.')
      : null);
  const walletPaymentErrorMessage = walletPayment.error
    ? walletServerMessage(walletPayment.error, 'The wallet payment could not be recorded.')
    : null;

  const stats = [
    ...(wallet.data
      ? [
          {
            label: 'Wallet balance',
            value: formatCurrency(wallet.data.balance, 'KES'),
            hint: `Wallet ${humanizeStatus(wallet.data.status)}`,
            icon: Wallet,
            tone: 'success' as const,
          },
        ]
      : []),
    {
      label: 'Ledger entries',
      value: formatCount(transactions.data?.total),
      hint: 'Backend-confirmed wallet activity',
      icon: Receipt,
    },
    {
      label: 'Quoted sessions',
      value: formatCount(awaitingPayment.length),
      hint: 'Awaiting wallet payment',
      icon: Clock3,
      tone: 'info' as const,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personal"
        title="My wallet"
        description="Balance, deposits, parking deductions and owner wallet payments as reported by the backend."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            loading={wallet.isFetching && !wallet.isLoading}
            onClick={refreshAll}
          >
            Refresh
          </Button>
        }
      />

      <DashboardStats
        stats={stats}
        loading={wallet.isLoading || transactions.isLoading || activeSessions.isLoading}
        error={undefined}
        onRetry={refreshAll}
      />

      <DashboardSection
        title="Wallet balance"
        description="Only backend-confirmed balance changes are displayed."
        actions={
          wallet.data ? (
            <Badge tone={wallet.data.status === 'ACTIVE' ? 'success' : 'danger'} dot>
              {humanizeStatus(wallet.data.status)}
            </Badge>
          ) : undefined
        }
        loading={wallet.isLoading}
        error={walletSectionError}
        onRetry={() => void wallet.refetch()}
        empty={wallet.isSuccess && !wallet.data}
        emptyTitle="No wallet record"
        emptyMessage="The backend could not return a wallet for this account."
      >
        {wallet.data && (
          <div>
            <p className="text-3xl font-semibold tracking-tight text-ink-950">
              {formatCurrency(wallet.data.balance, 'KES')}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Wallet #{wallet.data.walletId} · Updated {formatDateTime(wallet.data.updatedAt)}
            </p>
          </div>
        )}
      </DashboardSection>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card
          title="Initiate M-Pesa deposit"
          description="The backend starts an STK push. The gateway response is an initiation acknowledgement, not a credited deposit."
        >
          <form className="space-y-4" onSubmit={handleDeposit} noValidate>
            <Input
              label="Amount (KES)"
              type="number"
              min="0.01"
              step="0.01"
              value={amountInput}
              onChange={(event) => {
                setAmountInput(event.target.value);
                setDepositError(null);
              }}
              placeholder="1000.00"
              required
            />
            <Input
              label="M-Pesa phone number"
              type="tel"
              value={phoneNumber}
              onChange={(event) => {
                setPhoneNumber(event.target.value);
                setDepositError(null);
              }}
              placeholder="07xxxxxxxx"
              autoComplete="off"
              required
            />
            {depositErrorMessage && (
              <p
                role="alert"
                className="rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
              >
                {depositErrorMessage}
              </p>
            )}
            <Button type="submit" loading={deposit.isPending} disabled={deposit.isPending}>
              Send deposit prompt
            </Button>
          </form>

          {lastDeposit && (
            <div className="mt-5 rounded-control border border-brand-100 bg-brand-50/70 p-4">
              <p className="text-sm font-semibold text-brand-900">STK push initiated</p>
              <p className="mt-1 text-xs text-slate-600">
                Complete the prompt on your phone, then refresh to let the backend report the
                current balance and ledger.
              </p>
              <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <Detail
                  label="Amount"
                  value={formatCurrency(lastDeposit.amount, lastDeposit.currency)}
                />
                <Detail label="Gateway response code" value={lastDeposit.status} />
                <Detail label="Checkout request ID" value={lastDeposit.checkoutRequestId} />
                <Detail label="Merchant request ID" value={lastDeposit.merchantRequestId} />
              </dl>
              <Button className="mt-4" variant="secondary" onClick={refreshConfirmed}>
                Refresh balance and activity
              </Button>
            </div>
          )}
        </Card>

        <Card
          title="Deposit confirmation"
          description="The backend has no deposit-status endpoint or deposit polling route."
        >
          <p className="text-sm leading-6 text-slate-600">
            A wallet balance changes only after the verified provider callback credits the wallet.
            The gateway response code above does not mean the deposit succeeded, and the backend
            does not expose a deposit lifecycle status to the browser.
          </p>
          <p className="mt-4 text-xs text-slate-500">
            Refunds are not implemented by the backend. A refund row would be displayed only if the
            backend ever returned one; no refund action is offered.
          </p>
        </Card>
      </div>

      <DashboardSection
        title="Pay quoted session from wallet"
        description="Owner-only wallet payment for sessions the staff already moved to awaiting payment."
        loading={activeSessions.isLoading}
        error={activeSessions.error}
        onRetry={() => void activeSessions.refetch()}
        empty={activeSessions.isSuccess && awaitingPayment.length === 0}
        emptyTitle="No quoted sessions"
        emptyMessage="No session owned by you is currently awaiting payment."
        bodyClassName="p-0"
      >
        <DataTable
          columns={payableColumns}
          data={awaitingPayment}
          getRowId={(row) => row.sessionId}
          caption="Sessions awaiting wallet payment"
        />
        {walletPaymentErrorMessage && (
          <p
            role="alert"
            className="mx-5 mb-5 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
          >
            {walletPaymentErrorMessage}
          </p>
        )}
      </DashboardSection>

      <DashboardSection
        title="Wallet transactions"
        description={`${formatCount(transactions.data?.total)} backend ledger entries`}
        loading={transactions.isLoading}
        error={transactions.error}
        onRetry={() => void transactions.refetch()}
        empty={transactions.isSuccess && items.length === 0}
        emptyTitle="No wallet activity"
        emptyMessage="No deposits or parking deductions have been recorded for this wallet."
        bodyClassName="p-0"
      >
        <DataTable
          columns={walletTransactionColumns}
          data={items}
          getRowId={(row) => row.walletTransactionId}
          caption="Wallet transaction history"
        />
        {(transactions.data?.total ?? 0) > WALLET_PAGE_SIZE && (
          <Pagination
            page={page + 1}
            pageSize={WALLET_PAGE_SIZE}
            total={transactions.data?.total ?? 0}
            onPageChange={(next) => setPage(next - 1)}
          />
        )}
      </DashboardSection>
    </div>
  );
}
