import { BarChart } from '@/components/charts/BarChart';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/features/auth/authContext';
import { dateInputToInstant, formatCount, formatCurrency, formatDateTime } from '@/lib/format';
import { CarFront, CheckCircle2, Clock3, RefreshCw, Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  const isAttendant = user?.role === 'ATTENDANT';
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
    ? isAttendant
      ? [
          {
            label: 'Active sessions',
            value: formatCount(summary.activeSessions),
            hint: `${formatCount(summary.completedSessions)} completed`,
            icon: Clock3,
            tone: 'info' as const,
          },
          {
            label: 'Available spaces',
            value: formatCount(summary.availableSpaces),
            hint: 'Reported by the backend',
            icon: CheckCircle2,
            tone: 'success' as const,
          },
          {
            label: 'Daily revenue',
            value: formatCurrency(summary.dailyRevenue, 'KES'),
            hint: 'Successful payments today',
            icon: Wallet,
          },
          {
            label: 'Registered vehicles',
            value: formatCount(summary.totalVehicles),
            hint: 'Vehicles in the backend',
            icon: Users,
          },
        ]
      : [
          {
            label: 'Registered vehicles',
            value: formatCount(summary.totalVehicles),
            hint: 'Vehicles in the backend',
            icon: Users,
          },
          {
            label: 'Available spaces',
            value: formatCount(summary.availableSpaces),
            hint: `Of ${formatCount(summary.totalCapacity)} total spaces`,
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
            label: 'Daily revenue',
            value: formatCurrency(summary.dailyRevenue, 'KES'),
            hint: `Week: ${formatCurrency(summary.weeklyRevenue, 'KES')}`,
            icon: Wallet,
          },
        ]
    : [];

  const occupancyPercent =
    summary && summary.totalCapacity > 0
      ? Math.min(100, Math.round((summary.occupiedSpaces / summary.totalCapacity) * 100))
      : 0;

  const onRefresh = () => {
    void dashboard.refetchAll();
  };

  const outstandingSection = (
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
  );

  const reportSections = (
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
              <Badge key={method} tone="success">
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
        />
        <p className="mt-4 text-xs text-slate-500">
          {formatCount(occupancy?.availableNow)} spaces currently available across active lots.
        </p>
      </DashboardSection>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isAttendant ? 'Attendant workspace' : 'Operations overview'}
        title={isAttendant ? 'Attendant dashboard' : 'Parking overview'}
        description={
          isAttendant
            ? 'Check vehicles in, clear outstanding payments and keep parking moving.'
            : 'Current operational and financial figures reported by the parking backend.'
        }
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
              leftIcon={<CarFront aria-hidden="true" className="h-4 w-4" />}
              onClick={() => navigate('/operations')}
            >
              Check in vehicle
            </Button>
          </>
        }
      />

      <DashboardStats
        stats={stats}
        loading={dashboard.summary.isLoading}
        error={dashboard.summary.error}
        onRetry={() => void dashboard.summary.refetch()}
      />

      {summary && (
        <Card
          title="Occupancy snapshot"
          description="Active parking spaces reported by the backend"
          actions={
            <Badge tone={occupancyPercent >= 85 ? 'warning' : 'success'} dot>
              {occupancyPercent}% occupied
            </Badge>
          }
        >
          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-brand-50"
            role="progressbar"
            aria-label="Occupied parking spaces"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={occupancyPercent}
          >
            <div
              className="h-full rounded-full bg-brand-600 transition-[width]"
              style={{ width: `${occupancyPercent}%` }}
            />
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
            <span>{formatCount(summary.occupiedSpaces)} occupied</span>
            <span>{formatCount(summary.availableSpaces)} available</span>
            <span>{formatCount(summary.totalCapacity)} total capacity</span>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            Summary generated {formatDateTime(summary.generatedAt)} · Times shown in Africa/Nairobi.
          </p>
        </Card>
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

      {isAttendant ? (
        <div className="space-y-6">
          {outstandingSection}
          {reportSections}
        </div>
      ) : (
        <div className="space-y-6">
          {reportSections}
          {outstandingSection}
        </div>
      )}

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
