import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Select } from '@/components/common/Select';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { DashboardStats } from '@/features/dashboard/components/DashboardStats';
import {
  outstandingColumns,
  paymentColumns,
  sessionColumns,
} from '@/features/dashboard/components/dashboardColumns';
import { dashboardService } from '@/features/dashboard/services/dashboardService';
import type {
  PaymentMethod,
  PaymentStatus,
  ParkingSessionStatus,
  RevenueGroupBy,
  VehicleType,
} from '@/features/dashboard/types';
import {
  PAYMENT_METHOD_LABELS,
  VEHICLE_TYPE_LABELS,
  humanizeStatus,
} from '@/features/dashboard/utils/status';
import { dateInputToInstant, formatCount, formatCurrency } from '@/lib/format';
import { useQuery } from '@tanstack/react-query';
import { CarFront, CheckCircle2, CreditCard, RefreshCw, Wallet } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';

function parsePositiveId(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

function FilterGroup({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-eyebrow uppercase text-brand-700">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

const groupByOptions: { value: RevenueGroupBy; label: string }[] = [
  { value: 'DAY', label: 'Day' },
  { value: 'WEEK', label: 'Week' },
  { value: 'MONTH', label: 'Month' },
];

const methodOptions = [
  { value: '', label: 'All methods' },
  ...(['MPESA', 'WALLET', 'CASH'] as PaymentMethod[]).map((value) => ({
    value,
    label: PAYMENT_METHOD_LABELS[value],
  })),
];

const paymentStatusOptions = [
  { value: '', label: 'All statuses' },
  ...(['INITIATED', 'PENDING', 'SUCCESS', 'FAILED', 'REVERSED'] as PaymentStatus[]).map(
    (value) => ({ value, label: humanizeStatus(value) }),
  ),
];

const sessionStatusOptions = [
  { value: '', label: 'All statuses' },
  ...(['ACTIVE', 'AWAITING_PAYMENT', 'COMPLETED', 'CANCELLED'] as ParkingSessionStatus[]).map(
    (value) => ({ value, label: humanizeStatus(value) }),
  ),
];

const vehicleTypeOptions = [
  { value: '', label: 'All types' },
  ...(['MOTORCYCLE', 'SEDAN', 'SUV', 'PICKUP', 'VAN', 'BUS', 'OTHER'] as VehicleType[]).map(
    (value) => ({ value, label: VEHICLE_TYPE_LABELS[value] }),
  ),
];

export function ReportsPage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [lotInput, setLotInput] = useState('');
  const [groupBy, setGroupBy] = useState<RevenueGroupBy>('DAY');
  const [revenueMethod, setRevenueMethod] = useState<PaymentMethod | ''>('');
  const [sessionStatus, setSessionStatus] = useState<ParkingSessionStatus | ''>('');
  const [vehicleType, setVehicleType] = useState<VehicleType | ''>('');
  const [vehicleIdInput, setVehicleIdInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | ''>('');

  const from = fromDate ? dateInputToInstant(fromDate) : undefined;
  const to = toDate ? dateInputToInstant(toDate, true) : undefined;
  const lotId = parsePositiveId(lotInput);
  const vehicleId = parsePositiveId(vehicleIdInput);
  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  const invalidLot = lotInput.trim() !== '' && lotId === undefined;
  const invalidVehicleId = vehicleIdInput.trim() !== '' && vehicleId === undefined;
  const invalid = invalidRange || invalidLot || invalidVehicleId;

  const revenueParams = useMemo(
    () => ({
      from,
      to,
      groupBy,
      lotId,
      paymentMethod: revenueMethod || undefined,
    }),
    [from, to, groupBy, lotId, revenueMethod],
  );
  const sessionParams = useMemo(
    () => ({
      from,
      to,
      lotId,
      status: sessionStatus || undefined,
      vehicleId,
      vehicleType: vehicleType || undefined,
    }),
    [from, to, lotId, sessionStatus, vehicleId, vehicleType],
  );
  const paymentParams = useMemo(
    () => ({
      from,
      to,
      lotId,
      method: paymentMethod || undefined,
      status: paymentStatus || undefined,
    }),
    [from, to, lotId, paymentMethod, paymentStatus],
  );
  const occupancyParams = useMemo(() => ({ from, to, lotId }), [from, to, lotId]);

  const revenue = useQuery({
    queryKey: ['reports', 'revenue', revenueParams],
    queryFn: () => dashboardService.getRevenueReport(revenueParams),
    enabled: !invalid,
  });
  const sessions = useQuery({
    queryKey: ['reports', 'sessions', sessionParams],
    queryFn: () => dashboardService.getSessionReport(sessionParams),
    enabled: !invalid,
  });
  const payments = useQuery({
    queryKey: ['reports', 'payments', paymentParams],
    queryFn: () => dashboardService.getPaymentReport(paymentParams),
    enabled: !invalid,
  });
  const occupancy = useQuery({
    queryKey: ['reports', 'occupancy', occupancyParams],
    queryFn: () => dashboardService.getOccupancyReport(occupancyParams),
    enabled: !invalid,
  });

  const refreshAll = () => {
    void Promise.all([
      revenue.refetch(),
      sessions.refetch(),
      payments.refetch(),
      occupancy.refetch(),
    ]);
  };

  const clearFilters = () => {
    setFromDate('');
    setToDate('');
    setLotInput('');
    setGroupBy('DAY');
    setRevenueMethod('');
    setSessionStatus('');
    setVehicleType('');
    setVehicleIdInput('');
    setPaymentMethod('');
    setPaymentStatus('');
  };

  const isFetching =
    revenue.isFetching || sessions.isFetching || payments.isFetching || occupancy.isFetching;
  const isLoading =
    revenue.isLoading || sessions.isLoading || payments.isLoading || occupancy.isLoading;

  const summaryStats = [
    {
      label: 'Total revenue',
      value: formatCurrency(revenue.data?.totalRevenue, 'KES'),
      hint: `${formatCount(revenue.data?.successfulPayments)} successful payments`,
      icon: Wallet,
      tone: 'success' as const,
    },
    {
      label: 'Sessions reported',
      value: formatCount(sessions.data?.totalSessions),
      hint: 'Matching session rows',
      icon: CarFront,
      tone: 'info' as const,
    },
    {
      label: 'Payment attempts',
      value: formatCount(payments.data?.totalAttempts),
      hint: `${formatCurrency(payments.data?.successfulAmount, 'KES')} successful`,
      icon: CreditCard,
    },
    {
      label: 'Occupied spaces',
      value: formatCount(occupancy.data?.occupiedNow),
      hint: `Of ${formatCount(occupancy.data?.totalCapacity)} reported spaces`,
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="Read-only revenue, session, payment and occupancy reports from the backend report endpoints."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            loading={isFetching && !isLoading}
            disabled={invalid}
            onClick={refreshAll}
          >
            Refresh
          </Button>
        }
      />

      <Card
        title="Report filters"
        description="Only parameters supported by the backend are shown. Dates are converted to Africa/Nairobi instants."
      >
        <div className="grid gap-6 xl:grid-cols-2">
          <FilterGroup title="Shared" hint="Applied to all four reports.">
            <Input
              label="From date"
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              error={invalidRange ? 'From date must be before or equal to to date.' : undefined}
            />
            <Input
              label="To date"
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              error={invalidRange ? 'To date must be after or equal to from date.' : undefined}
            />
            <Input
              label="Lot ID"
              type="number"
              min={1}
              step={1}
              value={lotInput}
              onChange={(event) => setLotInput(event.target.value)}
              placeholder="Any lot"
              error={invalidLot ? 'Enter a positive lot ID or leave blank.' : undefined}
            />
          </FilterGroup>

          <FilterGroup title="Revenue" hint="Revenue report only.">
            <Select
              label="Group revenue by"
              value={groupBy}
              options={groupByOptions}
              onChange={(event) => setGroupBy(event.target.value as RevenueGroupBy)}
            />
            <Select
              label="Revenue method"
              value={revenueMethod}
              options={methodOptions}
              onChange={(event) => setRevenueMethod(event.target.value as PaymentMethod | '')}
            />
          </FilterGroup>

          <FilterGroup title="Sessions" hint="Session report only.">
            <Select
              label="Session status"
              value={sessionStatus}
              options={sessionStatusOptions}
              onChange={(event) =>
                setSessionStatus(event.target.value as ParkingSessionStatus | '')
              }
            />
            <Select
              label="Session vehicle type"
              value={vehicleType}
              options={vehicleTypeOptions}
              onChange={(event) => setVehicleType(event.target.value as VehicleType | '')}
            />
            <Input
              label="Session vehicle ID"
              type="number"
              min={1}
              step={1}
              value={vehicleIdInput}
              onChange={(event) => setVehicleIdInput(event.target.value)}
              placeholder="Any vehicle"
              error={invalidVehicleId ? 'Enter a positive vehicle ID or leave blank.' : undefined}
            />
          </FilterGroup>

          <FilterGroup title="Payments" hint="Payment report only.">
            <Select
              label="Payment method"
              value={paymentMethod}
              options={methodOptions}
              onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod | '')}
            />
            <Select
              label="Payment status"
              value={paymentStatus}
              options={paymentStatusOptions}
              onChange={(event) => setPaymentStatus(event.target.value as PaymentStatus | '')}
            />
          </FilterGroup>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-slate-500">
            Occupancy uses the shared date and lot filters only.
          </p>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </Card>

      {invalid ? (
        <Card title="Check the filters">
          <p
            role="alert"
            className="rounded-control border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
          >
            Fix the highlighted filter errors above. Reports are not loaded while the filters are
            invalid.
          </p>
        </Card>
      ) : (
        <>
          <DashboardStats
            stats={summaryStats}
            loading={isLoading}
            error={undefined}
            onRetry={refreshAll}
          />

          <DashboardSection
            title="Revenue report"
            description="Backend totals and grouped buckets from successful payments"
            actions={
              revenue.data ? (
                <Badge tone="success" dot>
                  {formatCurrency(revenue.data.totalRevenue, 'KES')} total
                </Badge>
              ) : undefined
            }
            loading={revenue.isLoading}
            error={revenue.error}
            onRetry={() => void revenue.refetch()}
            empty={revenue.isSuccess && (revenue.data?.buckets.length ?? 0) === 0}
            emptyTitle="No revenue buckets"
            emptyMessage="No successful payments matched the selected revenue filters."
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink-900">Revenue buckets</h3>
                <p className="text-xs text-slate-500">
                  Grouped by {groupBy.toLowerCase()} · {formatCount(revenue.data?.buckets.length)}{' '}
                  buckets
                </p>
              </div>
              <DataTable
                columns={[
                  { id: 'period', header: 'Period', cell: (row) => row.period },
                  {
                    id: 'amount',
                    header: 'Amount (KES)',
                    cell: (row) => formatCurrency(row.amount, 'KES'),
                  },
                  {
                    id: 'count',
                    header: 'Successful payments',
                    cell: (row) => formatCount(row.paymentCount),
                  },
                ]}
                data={revenue.data?.buckets ?? []}
                getRowId={(row) => row.period}
                caption="Revenue buckets by period"
                emptyMessage="No revenue buckets matched these filters."
              />
              {revenue.data && Object.keys(revenue.data.revenueByPaymentMethod).length > 0 && (
                <div className="border-t border-border pt-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Revenue by payment method
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {Object.entries(revenue.data.revenueByPaymentMethod).map(([method, amount]) => (
                      <Badge key={method} tone="success">
                        {PAYMENT_METHOD_LABELS[method as PaymentMethod]}:{' '}
                        {formatCurrency(amount, 'KES')}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </DashboardSection>

          <DashboardSection
            title="Session report"
            description="Parking sessions reported by the backend"
            actions={
              sessions.data ? (
                <Badge tone="info" dot>
                  {formatCount(sessions.data.totalSessions)} sessions
                </Badge>
              ) : undefined
            }
            loading={sessions.isLoading}
            error={sessions.error}
            onRetry={() => void sessions.refetch()}
            empty={sessions.isSuccess && (sessions.data?.sessions.length ?? 0) === 0}
            emptyTitle="No sessions"
            emptyMessage="No sessions matched the selected session filters."
            bodyClassName="p-0"
          >
            <div className="px-5 pt-5">
              <h3 className="text-sm font-semibold text-ink-900">Session rows</h3>
              <p className="mt-1 text-xs text-slate-500">
                Filtered by date, lot, status, vehicle ID and vehicle type.
              </p>
            </div>
            <DataTable
              columns={sessionColumns}
              data={sessions.data?.sessions ?? []}
              getRowId={(row) => row.sessionId}
              caption="Session report rows"
              emptyMessage="No session rows matched these filters."
            />
          </DashboardSection>

          <DashboardSection
            title="Payment report"
            description="Backend-reported attempts and outstanding sessions"
            actions={
              payments.data ? (
                <Badge tone="info" dot>
                  {formatCount(payments.data.totalAttempts)} attempts
                </Badge>
              ) : undefined
            }
            loading={payments.isLoading}
            error={payments.error}
            onRetry={() => void payments.refetch()}
            empty={
              payments.isSuccess &&
              (payments.data?.payments.length ?? 0) === 0 &&
              (payments.data?.outstanding.length ?? 0) === 0
            }
            emptyTitle="No payment records"
            emptyMessage="No payment or outstanding records matched the selected filters."
            bodyClassName="p-0"
          >
            <div className="px-5 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink-900">Payment attempts</h3>
                <Badge tone="neutral">{formatCount(payments.data?.totalAttempts)} total</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {formatCurrency(payments.data?.successfulAmount, 'KES')} successful from the
                backend.
              </p>
            </div>
            <DataTable
              columns={paymentColumns}
              data={payments.data?.payments ?? []}
              getRowId={(row) => row.paymentId}
              caption="Payment report attempts"
              emptyMessage="No payment attempts matched these filters."
            />
            <div className="border-t border-border px-5 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink-900">Outstanding sessions</h3>
                <Badge tone="warning" dot>
                  {formatCount(payments.data?.outstanding.length)} rows
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Sessions with an unpaid balance. Filtered by date and lot by the backend.
              </p>
            </div>
            <DataTable
              columns={outstandingColumns}
              data={payments.data?.outstanding ?? []}
              getRowId={(row) => row.sessionId}
              caption="Payment report outstanding sessions"
              emptyMessage="No outstanding sessions matched these filters."
            />
          </DashboardSection>

          <DashboardSection
            title="Occupancy report"
            description="Backend-reported spaces by parking lot"
            actions={
              occupancy.data ? (
                <Badge tone="success" dot>
                  {formatCount(occupancy.data.occupiedNow)} of{' '}
                  {formatCount(occupancy.data.totalCapacity)} occupied
                </Badge>
              ) : undefined
            }
            loading={occupancy.isLoading}
            error={occupancy.error}
            onRetry={() => void occupancy.refetch()}
            empty={occupancy.isSuccess && (occupancy.data?.lots.length ?? 0) === 0}
            emptyTitle="No occupancy rows"
            emptyMessage="No lots matched the selected occupancy filters."
            bodyClassName="p-0"
          >
            <div className="px-5 pt-5">
              <h3 className="text-sm font-semibold text-ink-900">Occupancy rows</h3>
              <p className="mt-1 text-xs text-slate-500">
                One row per lot, filtered by date and lot only.
              </p>
            </div>
            <DataTable
              columns={[
                { id: 'lot', header: 'Lot', cell: (row) => row.lotName },
                { id: 'status', header: 'Status', cell: (row) => humanizeStatus(row.status) },
                {
                  id: 'capacity',
                  header: 'Total capacity',
                  cell: (row) => formatCount(row.totalCapacity),
                },
                {
                  id: 'occupied',
                  header: 'Occupied now',
                  cell: (row) => formatCount(row.occupiedNow),
                },
                {
                  id: 'available',
                  header: 'Available now',
                  cell: (row) => formatCount(row.availableNow),
                },
                {
                  id: 'sessions',
                  header: 'Sessions in period',
                  cell: (row) => formatCount(row.sessionsInPeriod),
                },
                {
                  id: 'completed',
                  header: 'Completed in period',
                  cell: (row) => formatCount(row.completedInPeriod),
                },
              ]}
              data={occupancy.data?.lots ?? []}
              getRowId={(row) => row.lotId}
              caption="Occupancy rows by lot"
              emptyMessage="No occupancy rows matched these filters."
            />
          </DashboardSection>

          <Card
            title="Report scope"
            description="Read-only figures from the backend report endpoints."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-control border border-border bg-surface-muted/60 p-4">
                <p className="text-sm font-semibold text-ink-900">Backend-reported values</p>
                <p className="mt-1 text-xs text-slate-600">
                  Totals, buckets, attempts and outstanding rows come from the backend. Times use
                  Africa/Nairobi formatting.
                </p>
              </div>
              <div className="rounded-control border border-brand-100 bg-brand-50/70 p-4">
                <p className="text-sm font-semibold text-brand-900">No changes from this page</p>
                <p className="mt-1 text-xs text-slate-600">
                  Reports display data only and do not modify parking records.
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
