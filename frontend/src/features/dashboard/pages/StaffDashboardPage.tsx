import { BarChart } from '@/components/charts/BarChart';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/features/auth/authContext';
import { formatCount, formatCurrency, formatDateTime, dateInputToInstant } from '@/lib/format';
import {
  Activity,
  Car,
  CheckCircle2,
  Clock3,
  CreditCard,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { Card } from '@/components/common/Card';
import { DashboardSection } from '../components/DashboardSection';
import { DashboardStats } from '../components/DashboardStats';
import { outstandingColumns, paymentColumns, sessionColumns } from '../components/dashboardColumns';
import { useStaffDashboard } from '../hooks/useStaffDashboard';
import type { RevenueGroupBy } from '../types';
import { PAYMENT_METHOD_LABELS } from '../utils/status';

const groupByOptions = [
  { value: 'DAY', label: 'Day' },
  { value: 'WEEK', label: 'Week' },
  { value: 'MONTH', label: 'Month' },
];

export function StaffDashboardPage() {
  const { user } = useAuth();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [groupBy, setGroupBy] = useState<RevenueGroupBy>('DAY');
  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  const dashboard = useStaffDashboard({
    from: dateInputToInstant(fromDate),
    to: dateInputToInstant(toDate, true),
    groupBy,
    enabled: !invalidRange,
  });

  const summary = dashboard.summary.data;
  const revenue = dashboard.revenue.data;
  const occupancy = dashboard.occupancy.data;
  const paymentReport = dashboard.payments.data;

  const stats = summary
    ? [
        {
          label: 'Total capacity',
          value: formatCount(summary.totalCapacity),
          hint: 'Spaces in active lots',
          icon: Car,
        },
        {
          label: 'Occupied spaces',
          value: formatCount(summary.occupiedSpaces),
          hint: 'Active or awaiting payment',
          icon: Activity,
          tone: 'warning' as const,
        },
        {
          label: 'Available spaces',
          value: formatCount(summary.availableSpaces),
          hint: 'Reported by the backend',
          icon: CheckCircle2,
          tone: 'success' as const,
        },
        {
          label: 'Active sessions',
          value: formatCount(summary.activeSessions),
          hint: `${formatCount(summary.completedSessions)} completed`,
          icon: Clock3,
          tone: 'info' as const,
        },
        {
          label: 'Registered vehicles',
          value: formatCount(summary.totalVehicles),
          hint: 'All vehicles in the backend',
          icon: Users,
        },
        {
          label: 'Daily revenue',
          value: formatCurrency(summary.dailyRevenue, 'KES'),
          hint: 'Successful payments today',
          icon: Wallet,
        },
        {
          label: 'Monthly revenue',
          value: formatCurrency(summary.monthlyRevenue, 'KES'),
          hint: `Week: ${formatCurrency(summary.weeklyRevenue, 'KES')}`,
          icon: Wallet,
          tone: 'success' as const,
        },
        {
          label: 'Payment attempts',
          value: formatCount(paymentReport?.totalAttempts),
          hint: `${formatCurrency(paymentReport?.successfulAmount, 'KES')} successful`,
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
        eyebrow="Operations overview"
        title={user?.role === 'ATTENDANT' ? 'Attendant dashboard' : 'Parking overview'}
        description="Live figures reported by the parking backend. Dates are interpreted in Africa/Nairobi time."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            loading={dashboard.isFetching && !dashboard.isLoading}
            onClick={onRefresh}
          >
            Refresh
          </Button>
        }
      />

      <DashboardStats
        stats={stats}
        loading={dashboard.summary.isLoading}
        error={dashboard.summary.error}
        onRetry={() => void dashboard.summary.refetch()}
      />

      {summary && (
        <p className="-mt-3 text-xs text-slate-500">
          Summary generated {formatDateTime(summary.generatedAt)} · Times shown in Africa/Nairobi.
        </p>
      )}

      <Card title="Report filters" description="Applied to revenue and occupancy reports only">
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            label="From date"
            type="date"
            value={fromDate}
            max={toDate || undefined}
            onChange={(event) => setFromDate(event.target.value)}
          />
          <Input
            label="To date"
            type="date"
            value={toDate}
            min={fromDate || undefined}
            onChange={(event) => setToDate(event.target.value)}
          />
          <div className="flex items-end gap-3">
            <Select
              label="Group revenue by"
              className="flex-1"
              value={groupBy}
              options={groupByOptions}
              onChange={(event) => setGroupBy(event.target.value as RevenueGroupBy)}
            />
            <Button
              variant="ghost"
              className="mb-0.5"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setGroupBy('DAY');
              }}
            >
              Clear
            </Button>
          </div>
        </div>
        {invalidRange && (
          <p role="alert" className="mt-3 text-sm font-medium text-danger-700">
            The start date must be before the end date. Reports are paused until this is corrected.
          </p>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <DashboardSection
          title="Revenue over time"
          description={`${formatCurrency(revenue?.totalRevenue, 'KES')} from ${formatCount(
            revenue?.successfulPayments,
          )} successful payments`}
          loading={dashboard.revenue.isLoading}
          error={dashboard.revenue.error}
          onRetry={() => void dashboard.revenue.refetch()}
          empty={!revenue?.buckets.length}
          emptyTitle="No successful payments"
          emptyMessage="There is no revenue to chart for the selected period."
        >
          <BarChart
            data={(revenue?.buckets ?? []).map((bucket) => ({
              label: bucket.period,
              value: bucket.amount,
            }))}
            valueLabel="Revenue"
            ariaLabel="Revenue by period from backend report"
            formatValue={(value) => formatCurrency(value, 'KES')}
            formatAxisValue={(value) => formatCount(value)}
          />
          {revenue && Object.keys(revenue.revenueByPaymentMethod).length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {Object.entries(revenue.revenueByPaymentMethod).map(([method, amount]) => (
                <Badge key={method} tone="info">
                  {PAYMENT_METHOD_LABELS[method as keyof typeof PAYMENT_METHOD_LABELS]}:{' '}
                  {formatCurrency(amount, 'KES')}
                </Badge>
              ))}
            </div>
          )}
        </DashboardSection>

        <DashboardSection
          title="Occupancy by lot"
          description={`${formatCount(occupancy?.occupiedNow)} occupied of ${formatCount(
            occupancy?.totalCapacity,
          )} active spaces`}
          loading={dashboard.occupancy.isLoading}
          error={dashboard.occupancy.error}
          onRetry={() => void dashboard.occupancy.refetch()}
          empty={!occupancy?.lots.length}
          emptyTitle="No parking lots"
          emptyMessage="No lots are available for this occupancy report."
        >
          <BarChart
            data={(occupancy?.lots ?? []).map((lot) => ({
              label: lot.lotName,
              value: lot.occupiedNow,
            }))}
            valueLabel="Occupied spaces"
            ariaLabel="Occupied spaces by parking lot from backend report"
            formatValue={(value) => `${formatCount(value)} spaces`}
            formatAxisValue={(value) => formatCount(value)}
            color="#0f766e"
          />
          <p className="mt-4 text-xs text-slate-500">
            {formatCount(occupancy?.availableNow)} spaces currently available across active lots.
          </p>
        </DashboardSection>
      </div>

      <DashboardSection
        title="Outstanding payments"
        description="Sessions awaiting payment with a positive balance reported by the backend"
        loading={dashboard.payments.isLoading}
        error={dashboard.payments.error}
        onRetry={() => void dashboard.payments.refetch()}
        empty={!paymentReport?.outstanding.length}
        emptyTitle="No outstanding payments"
        emptyMessage="There are no sessions with an unpaid balance."
        bodyClassName="p-0"
      >
        <DataTable
          columns={outstandingColumns}
          data={paymentReport?.outstanding ?? []}
          getRowId={(row) => row.sessionId}
          caption="Outstanding payment rows"
        />
      </DashboardSection>

      <div className="grid gap-6 xl:grid-cols-2">
        <DashboardSection
          title="Recent transactions"
          description="Latest ten payments by creation time"
          loading={dashboard.summary.isLoading}
          error={dashboard.summary.error}
          onRetry={() => void dashboard.summary.refetch()}
          empty={!summary?.recentTransactions.length}
          emptyTitle="No transactions"
          emptyMessage="No payments have been recorded yet."
          bodyClassName="p-0"
        >
          <DataTable
            columns={paymentColumns}
            data={summary?.recentTransactions ?? []}
            getRowId={(row) => row.paymentId}
            caption="Recent payment rows"
          />
        </DashboardSection>

        <DashboardSection
          title="Recent parking activity"
          description="Latest ten sessions by entry time"
          loading={dashboard.summary.isLoading}
          error={dashboard.summary.error}
          onRetry={() => void dashboard.summary.refetch()}
          empty={!summary?.recentActivity.length}
          emptyTitle="No parking activity"
          emptyMessage="No parking sessions have been recorded yet."
          bodyClassName="p-0"
        >
          <DataTable
            columns={sessionColumns}
            data={summary?.recentActivity ?? []}
            getRowId={(row) => row.sessionId}
            caption="Recent parking session rows"
          />
        </DashboardSection>
      </div>
    </div>
  );
}
