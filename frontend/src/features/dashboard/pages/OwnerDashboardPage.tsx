import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { formatCount, formatCurrency, formatDateTime } from '@/lib/format';
import { Car, Clock3, CreditCard, RefreshCw, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DashboardSection } from '../components/DashboardSection';
import { DashboardStats } from '../components/DashboardStats';
import {
  paymentColumns,
  sessionColumns,
  vehicleColumns,
  walletTransactionColumns,
} from '../components/dashboardColumns';
import { useOwnerDashboard } from '../hooks/useOwnerDashboard';
import { humanizeStatus } from '../utils/status';

export function OwnerDashboardPage() {
  const dashboard = useOwnerDashboard();
  const navigate = useNavigate();

  const wallet = dashboard.wallet.data;
  const walletStatusTone = wallet?.status === 'ACTIVE' ? 'success' : 'danger';

  const stats = wallet
    ? [
        {
          label: 'Wallet balance',
          value: formatCurrency(wallet.balance, 'KES'),
          hint: `Wallet ${humanizeStatus(wallet.status)}`,
          icon: Wallet,
          tone: 'success' as const,
        },
        {
          label: 'Active sessions',
          value: formatCount(dashboard.sessions.data?.total),
          hint: 'Your vehicles currently parked',
          icon: Clock3,
          tone: 'info' as const,
        },
        {
          label: 'Registered vehicles',
          value: formatCount(dashboard.vehicles.data?.total),
          hint: 'Vehicles linked to your account',
          icon: Car,
        },
        {
          label: 'Payments recorded',
          value: formatCount(dashboard.payments.data?.total),
          hint: 'Your payment attempts',
          icon: CreditCard,
        },
      ]
    : [];

  const onRefresh = () => {
    void dashboard.refetchAll();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Personal overview"
        title="My dashboard"
        description="Your vehicles, parking sessions, payments and wallet activity."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={dashboard.isFetching && !dashboard.isLoading}
              onClick={onRefresh}
            >
              Refresh
            </Button>
            <Button
              leftIcon={<Wallet aria-hidden="true" className="h-4 w-4" />}
              onClick={() => navigate('/wallet')}
            >
              Open wallet
            </Button>
          </>
        }
      />

      <DashboardStats
        stats={stats}
        loading={dashboard.isLoading}
        error={dashboard.wallet.error}
        onRetry={() => void dashboard.wallet.refetch()}
      />

      {wallet && (
        <Card
          title="Wallet"
          description={`Wallet ${wallet.walletId} · Updated ${formatDateTime(wallet.updatedAt)}`}
          actions={
            <Badge tone={walletStatusTone} dot>
              {humanizeStatus(wallet.status)}
            </Badge>
          }
        >
          <p className="text-3xl font-semibold tracking-tight text-ink-950">
            {formatCurrency(wallet.balance, 'KES')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Balances and transactions are reported by the backend in KES.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => navigate('/wallet')}>
              Manage wallet
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/payments')}>
              Payment history
            </Button>
          </div>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <DashboardSection
          title="Active sessions"
          description="Your vehicles currently checked in or awaiting payment"
          loading={dashboard.sessions.isLoading}
          error={dashboard.sessions.error}
          onRetry={() => void dashboard.sessions.refetch()}
          empty={!dashboard.sessions.data?.items.length}
          emptyTitle="No active sessions"
          emptyMessage="None of your vehicles is currently parked."
          bodyClassName="p-0"
        >
          <DataTable
            columns={sessionColumns}
            data={dashboard.sessions.data?.items ?? []}
            getRowId={(row) => row.sessionId}
            caption="Active parking sessions"
          />
        </DashboardSection>

        <DashboardSection
          title="Registered vehicles"
          description="Vehicles linked to your account"
          loading={dashboard.vehicles.isLoading}
          error={dashboard.vehicles.error}
          onRetry={() => void dashboard.vehicles.refetch()}
          empty={!dashboard.vehicles.data?.items.length}
          emptyTitle="No registered vehicles"
          emptyMessage="No vehicles are linked to your account."
          bodyClassName="p-0"
        >
          <DataTable
            columns={vehicleColumns}
            data={dashboard.vehicles.data?.items ?? []}
            getRowId={(row) => row.vehicleId}
            caption="Registered vehicles"
          />
        </DashboardSection>
      </div>

      <DashboardSection
        title="Payment history"
        description="Your latest ten payment attempts"
        loading={dashboard.payments.isLoading}
        error={dashboard.payments.error}
        onRetry={() => void dashboard.payments.refetch()}
        empty={!dashboard.payments.data?.items.length}
        emptyTitle="No payments"
        emptyMessage="No payment attempts have been recorded for your account."
        bodyClassName="p-0"
      >
        <DataTable
          columns={paymentColumns}
          data={dashboard.payments.data?.items ?? []}
          getRowId={(row) => row.paymentId}
          caption="Owner payment history"
        />
      </DashboardSection>

      <DashboardSection
        title="Wallet activity"
        description="Backend-recorded wallet transactions"
        loading={dashboard.transactions.isLoading}
        error={dashboard.transactions.error}
        onRetry={() => void dashboard.transactions.refetch()}
        empty={!dashboard.transactions.data?.items.length}
        emptyTitle="No wallet activity"
        emptyMessage="Your wallet has no recorded transactions yet."
        bodyClassName="p-0"
      >
        <DataTable
          columns={walletTransactionColumns}
          data={dashboard.transactions.data?.items ?? []}
          getRowId={(row) => row.walletTransactionId}
          caption="Wallet transactions"
        />
      </DashboardSection>
    </div>
  );
}
