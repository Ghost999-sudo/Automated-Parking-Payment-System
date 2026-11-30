import { Badge, type BadgeTone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { Skeleton } from '@/components/common/Skeleton';
import { useAuth } from '@/features/auth/authContext';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { formatCount } from '@/lib/format';
import { Plus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PARKING_LOT_PAGE_SIZE, useParkingLots } from '../hooks/useParkingLots';
import type { ParkingLotResponse, ParkingLotStatus } from '../types';

const statusTones: Record<ParkingLotStatus, BadgeTone> = {
  ACTIVE: 'success',
  INACTIVE: 'neutral',
};

export function ParkingLotsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';
  const facilities = useParkingLots();

  const columns: DataTableColumn<ParkingLotResponse>[] = [
    { id: 'name', header: 'Facility', cell: (row) => <strong>{row.lotName}</strong> },
    { id: 'location', header: 'Location', cell: (row) => row.location },
    {
      id: 'status',
      header: 'Status',
      cell: (row) => (
        <Badge tone={statusTones[row.status]} dot>
          {row.status === 'ACTIVE' ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      id: 'capacity',
      header: 'Capacity',
      cell: (row) => formatCount(row.totalCapacity),
    },
    {
      id: 'occupied',
      header: 'Occupied',
      cell: (row) => {
        const query = facilities.occupancyQueryByLot.get(row.lotId);
        if (query?.error) {
          return (
            <div className="flex items-center gap-2">
              <span className="text-danger-700">Unavailable</span>
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
                loading={query.isFetching}
                aria-label={`Retry occupancy for ${row.lotName}`}
                title="Retry occupancy"
                onClick={() => void query.refetch()}
              >
                Retry
              </Button>
            </div>
          );
        }
        if (query?.isLoading) return <Skeleton className="h-4 w-10" />;
        return formatCount(facilities.occupancyByLot.get(row.lotId)?.occupiedSpaces);
      },
    },
    {
      id: 'available',
      header: 'Available',
      cell: (row) => {
        const query = facilities.occupancyQueryByLot.get(row.lotId);
        if (query?.isLoading) return <Skeleton className="h-4 w-10" />;
        const occupancy = facilities.occupancyByLot.get(row.lotId);
        return occupancy ? (
          <span
            className={
              occupancy.availableSpaces === 0 ? 'font-semibold text-danger-700' : undefined
            }
          >
            {formatCount(occupancy.availableSpaces)}
          </span>
        ) : (
          '—'
        );
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => navigate(`/parking-lots/${row.lotId}`)}>
            View
          </Button>
          {isAdmin && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => navigate(`/parking-lots/${row.lotId}/edit`)}
            >
              Edit
            </Button>
          )}
        </div>
      ),
    },
  ];

  const metadata = facilities.list.data;
  const total = metadata?.total ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Management"
        title="Parking lots"
        description="Facility records and current occupancy reported by the backend."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={facilities.isFetching && !facilities.list.isLoading}
              onClick={() => void facilities.refetchAll()}
            >
              Refresh
            </Button>
            {isAdmin && (
              <Button
                leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
                onClick={() => navigate('/parking-lots/new')}
              >
                Create facility
              </Button>
            )}
          </>
        }
      />

      <DashboardSection
        title="Parking facilities"
        description={`${formatCount(total)} facilities reported by the backend`}
        loading={facilities.list.isLoading}
        error={facilities.list.error}
        onRetry={() => void facilities.list.refetch()}
        empty={facilities.lots.length === 0}
        emptyTitle="No parking facilities"
        emptyMessage="Create a facility to begin managing parking capacity."
        bodyClassName="p-0"
      >
        <DataTable
          columns={columns}
          data={facilities.lots}
          getRowId={(row) => row.lotId}
          caption="Parking facilities"
        />
        {metadata && total > PARKING_LOT_PAGE_SIZE && (
          <Pagination
            page={facilities.page + 1}
            pageSize={PARKING_LOT_PAGE_SIZE}
            total={total}
            onPageChange={(page) => facilities.setPage(page - 1)}
          />
        )}
      </DashboardSection>
    </div>
  );
}
