import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Select } from '@/components/common/Select';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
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
import { dateInputToInstant, formatCount, formatCurrency, formatDateTime } from '@/lib/format';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';

function parsePositiveId(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Insights"
        title="Reports"
        description="Administrative and operational reports from real backend report endpoints. No CSV/PDF export is shown because the backend does not expose export endpoints."
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            loading={isFetching && !isLoading}
            onClick={refreshAll}
          >
            Refresh
          </Button>
        }
      />

      <Card
        title="Report filters"
        description="Only backend-supported filters are shown. Dates are converted to ISO instants in Africa/Nairobi."
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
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
          <Select
            label="Revenue group by"
            value={groupBy}
            options={groupByOptions}
            onChange={(event) => setGroupBy(event.target.value as RevenueGroupBy)}
          />
          <Select
            label="Revenue payment method"
            value={revenueMethod}
            options={methodOptions}
            onChange={(event) => setRevenueMethod(event.target.value as PaymentMethod | '')}
          />
          <Select
            label="Session status"
            value={sessionStatus}
            options={sessionStatusOptions}
            onChange={(event) => setSessionStatus(event.target.value as ParkingSessionStatus | '')}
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
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Revenue uses `groupBy` and `paymentMethod`. Sessions use `status`, `vehicleId`,
            `vehicleType`. Payments use `method` and `status`. Occupancy uses date and lot only.
          </p>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </Card>

      {invalid && (
        <Card title="Invalid filters">
          <p role="alert" className="text-sm text-danger-700">
            Fix the filter errors above before loading reports.
          </p>
        </Card>
      )}

      <DashboardSection
        title="Revenue report"
        description={`${formatCurrency(revenue.data?.totalRevenue, 'KES')} from ${formatCount(revenue.data?.successfulPayments)} successful payments`}
        loading={revenue.isLoading}
        error={revenue.error}
        onRetry={() => void revenue.refetch()}
        empty={revenue.isSuccess && (revenue.data?.buckets.length ?? 0) === 0}
        emptyTitle="No revenue buckets"
        emptyMessage="No successful payments matched the selected revenue filters."
      >
        <div className="space-y-4">
          {revenue.data && Object.keys(revenue.data.revenueByPaymentMethod).length > 0 && (
            <div className="flex flex-wrap gap-2">
              {Object.entries(revenue.data.revenueByPaymentMethod).map(([method, amount]) => (
                <Badge key={method} tone="info">
                  {PAYMENT_METHOD_LABELS[method as PaymentMethod]}: {formatCurrency(amount, 'KES')}
                </Badge>
              ))}
            </div>
          )}
          <DataTable
            columns={[
              { id: 'period', header: 'Period', cell: (row) => row.period },
              { id: 'amount', header: 'Amount', cell: (row) => formatCurrency(row.amount, 'KES') },
              { id: 'count', header: 'Payments', cell: (row) => formatCount(row.paymentCount) },
            ]}
            data={revenue.data?.buckets ?? []}
            getRowId={(row) => row.period}
            caption="Revenue buckets"
          />
        </div>
      </DashboardSection>

      <DashboardSection
        title="Session report"
        description={`${formatCount(sessions.data?.totalSessions)} sessions reported by the backend`}
        loading={sessions.isLoading}
        error={sessions.error}
        onRetry={() => void sessions.refetch()}
        empty={sessions.isSuccess && (sessions.data?.sessions.length ?? 0) === 0}
        emptyTitle="No sessions"
        emptyMessage="No sessions matched the selected session filters."
        bodyClassName="p-0"
      >
        <DataTable
          columns={sessionColumns}
          data={sessions.data?.sessions ?? []}
          getRowId={(row) => row.sessionId}
          caption="Session report"
        />
      </DashboardSection>

      <DashboardSection
        title="Payment report"
        description={`${formatCount(payments.data?.totalAttempts)} attempts, ${formatCurrency(payments.data?.successfulAmount, 'KES')} successful`}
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
          <h3 className="text-sm font-semibold text-ink-900">Payment attempts</h3>
        </div>
        <DataTable
          columns={paymentColumns}
          data={payments.data?.payments ?? []}
          getRowId={(row) => row.paymentId}
          caption="Payment report attempts"
        />
        <div className="border-t border-border px-5 pt-5">
          <h3 className="text-sm font-semibold text-ink-900">Outstanding sessions</h3>
          <p className="mt-1 text-xs text-slate-500">
            Outstanding rows are filtered by date and lot by the backend.
          </p>
        </div>
        <DataTable
          columns={outstandingColumns}
          data={payments.data?.outstanding ?? []}
          getRowId={(row) => row.sessionId}
          caption="Payment report outstanding sessions"
        />
      </DashboardSection>

      <DashboardSection
        title="Occupancy report"
        description={`${formatCount(occupancy.data?.occupiedNow)} occupied of ${formatCount(occupancy.data?.totalCapacity)} reported spaces`}
        loading={occupancy.isLoading}
        error={occupancy.error}
        onRetry={() => void occupancy.refetch()}
        empty={occupancy.isSuccess && (occupancy.data?.lots.length ?? 0) === 0}
        emptyTitle="No occupancy rows"
        emptyMessage="No lots matched the selected occupancy filters."
        bodyClassName="p-0"
      >
        <DataTable
          columns={[
            { id: 'lot', header: 'Lot', cell: (row) => row.lotName },
            { id: 'status', header: 'Status', cell: (row) => humanizeStatus(row.status) },
            { id: 'capacity', header: 'Capacity', cell: (row) => formatCount(row.totalCapacity) },
            { id: 'occupied', header: 'Occupied now', cell: (row) => formatCount(row.occupiedNow) },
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
          caption="Occupancy report"
        />
      </DashboardSection>

      <Card title="Unsupported by backend">
        <p className="text-sm text-slate-600">
          CSV/PDF export, audit-log viewing, and system settings management are not presented as
          working features because the backend does not expose those operations.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Report times are displayed with the existing Africa/Nairobi formatting helpers. Generated
          at {formatDateTime(new Date().toISOString())}.
        </p>
      </Card>
    </div>
  );
}
