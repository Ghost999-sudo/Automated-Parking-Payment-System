import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { SearchField } from '@/components/common/SearchField';
import { Select } from '@/components/common/Select';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { VEHICLE_TYPE_LABELS } from '@/features/dashboard/utils/status';
import { useAuth } from '@/features/auth/authContext';
import { formatCount, formatDateTime } from '@/lib/format';
import { Plus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useVehicles, VEHICLE_PAGE_SIZE } from '../hooks/useVehicles';
import type { VehicleResponse } from '../types';
import { VEHICLE_TYPES } from '../types';

const typeOptions = [
  { value: '', label: 'All types' },
  ...VEHICLE_TYPES.map((value) => ({ value, label: VEHICLE_TYPE_LABELS[value] })),
];

export function VehiclesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canManage = user?.role === 'ADMIN' || user?.role === 'ATTENDANT';
  const vehicles = useVehicles(user?.role === 'ADMIN');

  const columns: DataTableColumn<VehicleResponse>[] = [
    { id: 'plate', header: 'Registration', cell: (row) => <strong>{row.plateNumber}</strong> },
    {
      id: 'type',
      header: 'Type',
      cell: (row) => <Badge tone="info">{VEHICLE_TYPE_LABELS[row.vehicleType]}</Badge>,
    },
    {
      id: 'details',
      header: 'Make / model',
      cell: (row) => [row.make, row.model].filter(Boolean).join(' ') || '—',
    },
    {
      id: 'owner',
      header: 'Owner ID',
      cell: (row) => (row.ownerId === null ? 'Unassigned' : String(row.ownerId)),
    },
    { id: 'registered', header: 'Registered', cell: (row) => formatDateTime(row.createdAt) },
    {
      id: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => navigate(`/vehicles/${row.vehicleId}`)}>
            View
          </Button>
          {canManage && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => navigate(`/vehicles/${row.vehicleId}/edit`)}
            >
              Edit
            </Button>
          )}
        </div>
      ),
    },
  ];

  const total = vehicles.list.data?.total ?? 0;
  const metadata = vehicles.list.data;
  const hasBackendRows = Boolean(metadata?.items.length);
  const emptyTitle = vehicles.searchInput
    ? 'No matching vehicles'
    : vehicles.typeFilter
      ? 'No vehicles of that type on this page'
      : 'No vehicles registered';
  const emptyMessage = vehicles.searchInput
    ? 'The backend returned no vehicles for this registration number.'
    : vehicles.typeFilter
      ? 'Try another page or clear the type filter.'
      : user?.role === 'OWNER'
        ? 'No vehicles are associated with your account yet.'
        : 'Register a vehicle to see it here.';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="Vehicles"
        description={
          user?.role === 'OWNER'
            ? 'Vehicles associated with your account, as reported by the backend.'
            : 'Search the backend vehicle register and open records for details and parking history.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={vehicles.isFetching && !vehicles.list.isLoading}
              onClick={() => void vehicles.refetchAll()}
            >
              Refresh
            </Button>
            {canManage && (
              <Button
                leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
                onClick={() => navigate('/vehicles/new')}
              >
                Register vehicle
              </Button>
            )}
          </>
        }
      />

      <Card title="Filters" description="Registration search is performed by the backend">
        <div className="grid gap-4 md:grid-cols-2">
          <SearchField
            hideLabel
            label="Search by registration number"
            placeholder="Search registration number"
            value={vehicles.searchInput}
            onChange={(event) => vehicles.setSearchInput(event.target.value)}
          />
          <Select
            label="Vehicle type (this page)"
            value={vehicles.typeFilter}
            options={typeOptions}
            onChange={(event) =>
              vehicles.setTypeFilter(event.target.value as typeof vehicles.typeFilter)
            }
          />
        </div>
        <p className="mt-3 text-xs text-slate-500">
          The vehicle endpoint supports registration search only. Type filtering applies to the page
          returned by the backend.
        </p>
      </Card>

      <DashboardSection
        title="Vehicle records"
        description={`${formatCount(total)} records reported by the backend`}
        loading={vehicles.list.isLoading}
        error={vehicles.list.error}
        onRetry={() => void vehicles.list.refetch()}
        empty={!vehicles.items.length}
        emptyTitle={emptyTitle}
        emptyMessage={emptyMessage}
        bodyClassName="p-0"
      >
        <DataTable
          columns={columns}
          data={vehicles.items}
          getRowId={(row) => row.vehicleId}
          caption="Vehicle records"
        />
        {metadata && total > VEHICLE_PAGE_SIZE && (
          <Pagination
            page={vehicles.page + 1}
            pageSize={VEHICLE_PAGE_SIZE}
            total={total}
            onPageChange={(page) => vehicles.setPage(page - 1)}
          />
        )}
        {hasBackendRows && vehicles.typeFilter && vehicles.items.length === 0 && (
          <p className="border-t border-border px-5 py-3 text-xs text-slate-500">
            No vehicles on this backend page match the selected type.
          </p>
        )}
      </DashboardSection>
    </div>
  );
}
