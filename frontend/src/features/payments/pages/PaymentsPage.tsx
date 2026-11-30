import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { Input } from '@/components/common/Input';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/features/auth/authContext';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { DashboardStats } from '@/features/dashboard/components/DashboardStats';
import {
  outstandingColumns,
  paymentColumns,
} from '@/features/dashboard/components/dashboardColumns';
import { dashboardService } from '@/features/dashboard/services/dashboardService';
import { PAYMENT_METHOD_LABELS, humanizeStatus } from '@/features/dashboard/utils/status';
import { useQuery } from '@tanstack/react-query';
import { formatCount, formatCurrency, dateInputToInstant } from '@/lib/format';
import { BarChart3, CreditCard, List, RefreshCw, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePayments } from '../hooks/usePayments';
import { PAYMENT_HISTORY_SORT, PAYMENT_PAGE_SIZE } from '../services/paymentService';
import type { PaymentMethod, PaymentStatus, PaymentResponse } from '@/features/dashboard/types';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '../types';
import { paymentHistoryMessage } from '../utils/errors';

function parsePositiveId(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

const statusOptions = [
  { value: '', label: 'All statuses' },
  ...PAYMENT_STATUSES.map((value) => ({ value, label: humanizeStatus(value) })),
];

const sortOptions = [
  { value: PAYMENT_HISTORY_SORT, label: 'Newest first' },
  { value: 'createdAt,ASC', label: 'Oldest first' },
  { value: 'amount,DESC', label: 'Highest amount' },
  { value: 'amount,ASC', label: 'Lowest amount' },
  { value: 'paymentId,DESC', label: 'Newest payment ID' },
];

const methodOptions = [
  { value: '', label: 'All methods' },
  ...PAYMENT_METHODS.map((value) => ({ value, label: PAYMENT_METHOD_LABELS[value] })),
];

export function PaymentsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isStaff = user?.role === 'ADMIN' || user?.role === 'ATTENDANT';

  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [sessionInput, setSessionInput] = useState('');
  const [sort, setSort] = useState(PAYMENT_HISTORY_SORT);
  const [page, setPage] = useState(0);

  const sessionId = parsePositiveId(sessionInput);
  const sessionInvalid = sessionInput.trim() !== '' && sessionId === null;
  const filters = useMemo(
    () => ({ sessionId, status: statusFilter, sort, page }),
    [sessionId, statusFilter, sort, page],
  );
  const { payments, items } = usePayments(filters, !sessionInvalid);

  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');
  const [reportLotInput, setReportLotInput] = useState('');
  const [reportMethod, setReportMethod] = useState<PaymentMethod | ''>('');
  const [reportStatus, setReportStatus] = useState<PaymentStatus | ''>('');

  const reportFromInstant = reportFrom ? dateInputToInstant(reportFrom) : undefined;
  const reportToInstant = reportTo ? dateInputToInstant(reportTo, true) : undefined;
  const reportLotId = parsePositiveId(reportLotInput);
  const reportInvalid =
    (Boolean(reportFrom) && !reportFromInstant) ||
    (Boolean(reportTo) && !reportToInstant) ||
    (reportLotInput.trim() !== '' && reportLotId === null);

  const reportFilters = useMemo(
    () => ({
      from: reportFromInstant,
      to: reportToInstant,
      lotId: reportLotId ?? undefined,
      method: reportMethod || undefined,
      status: reportStatus || undefined,
    }),
    [reportFromInstant, reportToInstant, reportLotId, reportMethod, reportStatus],
  );

  const report = useQuery({
    queryKey: ['dashboard', 'payments', 'report', reportFilters],
    queryFn: () => dashboardService.getPaymentReport(reportFilters),
    enabled: isStaff && !reportInvalid,
  });

  const actionColumns: DataTableColumn<PaymentResponse>[] = [
    ...paymentColumns,
    {
      id: 'actions',
      header: 'Actions',
      cell: (row) => (
        <Button size="sm" variant="ghost" onClick={() => navigate(`/payments/${row.paymentId}`)}>
          View
        </Button>
      ),
    },
  ];

  const clearFilters = () => {
    setStatusFilter('');
    setSessionInput('');
    setSort(PAYMENT_HISTORY_SORT);
    setPage(0);
  };

  const refreshAll = () => {
    void payments.refetch();
    if (isStaff) void report.refetch();
  };

  const reportPayments = report.data?.payments ?? [];
  const outstanding = report.data?.outstanding ?? [];

  const paymentsSectionError = payments.error
    ? new Error(paymentHistoryMessage(payments.error, 'The payment history could not be loaded.'))
    : undefined;
  const reportSectionError = report.error
    ? new Error(paymentHistoryMessage(report.error, 'The payment report could not be loaded.'))
    : undefined;

  const stats = [
    {
      label: 'Payment attempts',
      value: formatCount(payments.data?.total),
      hint:
        sessionId !== null || statusFilter
          ? 'Matching supported filters'
          : 'All records in your scope',
      icon: CreditCard,
    },
    {
      label: 'Rows on this page',
      value: formatCount(items.length),
      hint: `Page ${page + 1}`,
      icon: List,
    },
    ...(isStaff && report.data
      ? [
          {
            label: 'Report attempts',
            value: formatCount(report.data.totalAttempts),
            hint: 'Staff payment report',
            icon: BarChart3,
            tone: 'info' as const,
          },
          {
            label: 'Successful amount',
            value: formatCurrency(report.data.successfulAmount, 'KES'),
            hint: 'Reported successful payments',
            icon: Wallet,
            tone: 'success' as const,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial"
        title="Payments"
        description={
          isStaff
            ? 'Backend payment records. Staff can view all payments and use the supported report filters.'
            : 'Your payment attempts, scoped to your owned vehicles by the backend.'
        }
        actions={
          <Button
            variant="secondary"
            leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
            loading={payments.isFetching && !payments.isLoading}
            onClick={refreshAll}
          >
            Refresh
          </Button>
        }
      />

      <DashboardStats
        stats={stats}
        loading={payments.isLoading || (isStaff && report.isLoading)}
        error={undefined}
        onRetry={refreshAll}
      />

      <Card
        title="Payment history filters"
        description="The /payments endpoint supports status, session ID and pagination/sort only."
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Select
            label="Payment status"
            value={statusFilter}
            options={statusOptions}
            onChange={(event) => {
              setStatusFilter(event.target.value as PaymentStatus | '');
              setPage(0);
            }}
          />
          <Input
            label="Session ID"
            type="number"
            min={1}
            step={1}
            value={sessionInput}
            onChange={(event) => {
              setSessionInput(event.target.value);
              setPage(0);
            }}
            placeholder="Any session"
            error={sessionInvalid ? 'Enter a positive session ID or leave this blank.' : undefined}
          />
          <Select
            label="Sort"
            value={sort}
            options={sortOptions}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(0);
            }}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Reference, method and date filters are not supported by this endpoint and are not shown
            here.
          </p>
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </div>
      </Card>

      <DashboardSection
        title="Payment records"
        description={`${formatCount(payments.data?.total)} backend attempts`}
        loading={payments.isLoading}
        error={paymentsSectionError}
        onRetry={() => void payments.refetch()}
        empty={payments.isSuccess && items.length === 0}
        emptyTitle="No payment records"
        emptyMessage={
          sessionId !== null || statusFilter
            ? 'No backend payments match these supported filters.'
            : 'No payment attempts have been recorded yet.'
        }
        bodyClassName="p-0"
      >
        <DataTable
          columns={actionColumns}
          data={items}
          getRowId={(row) => row.paymentId}
          caption="Payment history"
        />
        {(payments.data?.total ?? 0) > PAYMENT_PAGE_SIZE && (
          <Pagination
            page={page + 1}
            pageSize={PAYMENT_PAGE_SIZE}
            total={payments.data?.total ?? 0}
            onPageChange={(next) => setPage(next - 1)}
          />
        )}
      </DashboardSection>

      {isStaff && (
        <>
          <Card
            title="Staff payment report filters"
            description="Method, date, lot and status filtering is available only through the staff /reports/payments endpoint."
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Input
                label="From date"
                type="date"
                value={reportFrom}
                onChange={(event) => setReportFrom(event.target.value)}
                error={reportFrom && !reportFromInstant ? 'Enter a valid date.' : undefined}
              />
              <Input
                label="To date"
                type="date"
                value={reportTo}
                onChange={(event) => setReportTo(event.target.value)}
                error={reportTo && !reportToInstant ? 'Enter a valid date.' : undefined}
              />
              <Input
                label="Lot ID"
                type="number"
                min={1}
                step={1}
                value={reportLotInput}
                onChange={(event) => setReportLotInput(event.target.value)}
                placeholder="Any lot"
                error={
                  reportLotInput.trim() !== '' && reportLotId === null
                    ? 'Enter a positive lot ID or leave this blank.'
                    : undefined
                }
              />
              <Select
                label="Method"
                value={reportMethod}
                options={methodOptions}
                onChange={(event) => setReportMethod(event.target.value as PaymentMethod | '')}
              />
              <Select
                label="Report status"
                value={reportStatus}
                options={statusOptions}
                onChange={(event) => setReportStatus(event.target.value as PaymentStatus | '')}
              />
            </div>
            <p className="mt-4 text-xs text-slate-500">
              Dates are sent as ISO instants. Method and status filter the report payment rows;
              outstanding sessions are filtered by date and lot only by the backend.
            </p>
          </Card>

          <DashboardSection
            title="Staff payment report"
            description="Totals and records returned by the backend report endpoint."
            loading={report.isLoading}
            error={reportSectionError}
            onRetry={() => void report.refetch()}
            empty={report.isSuccess && reportPayments.length === 0 && outstanding.length === 0}
            emptyTitle="No report records"
            emptyMessage="No backend payment or outstanding records match these report filters."
            bodyClassName="p-0"
          >
            <div className="grid gap-4 border-b border-border px-5 py-4 sm:grid-cols-2">
              <div className="rounded-control border border-brand-100 bg-brand-50/60 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                  Total attempts
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink-950">
                  {formatCount(report.data?.totalAttempts)}
                </p>
              </div>
              <div className="rounded-control border border-brand-100 bg-brand-50/60 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                  Successful amount
                </p>
                <p className="mt-1 text-2xl font-semibold text-ink-950">
                  {formatCurrency(report.data?.successfulAmount, 'KES')}
                </p>
              </div>
            </div>

            <div className="px-5 pt-5">
              <h3 className="text-sm font-semibold text-ink-900">Report payments</h3>
            </div>
            <DataTable
              columns={paymentColumns}
              data={reportPayments}
              getRowId={(row) => row.paymentId}
              caption="Staff payment report records"
            />

            <div className="border-t border-border px-5 pt-5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-ink-900">Outstanding sessions</h3>
                <Badge tone="warning" dot>
                  Requires payment
                </Badge>
              </div>
            </div>
            <DataTable
              columns={outstandingColumns}
              data={outstanding}
              getRowId={(row) => row.sessionId}
              caption="Outstanding parking sessions"
            />
          </DashboardSection>
        </>
      )}
    </div>
  );
}
