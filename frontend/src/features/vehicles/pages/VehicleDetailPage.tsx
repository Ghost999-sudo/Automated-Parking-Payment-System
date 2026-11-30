import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { useAuth } from '@/features/auth/authContext';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { sessionColumns } from '@/features/dashboard/components/dashboardColumns';
import { VEHICLE_TYPE_LABELS } from '@/features/dashboard/utils/status';
import { formatCount, formatDateTime } from '@/lib/format';
import { Pencil, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useVehicleDetail } from '../hooks/useVehicleDetail';

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-0 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900 sm:col-span-2 sm:mt-0">{value}</dd>
    </div>
  );
}

export function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const vehicleId = Number(id);
  const validId = Number.isInteger(vehicleId) && vehicleId > 0 ? vehicleId : null;
  const vehicle = useVehicleDetail(validId);
  const data = vehicle.detail.data;
  const canManage = user?.role === 'ADMIN' || user?.role === 'ATTENDANT';

  if (validId === null) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Vehicle record" title="Vehicle details" />
        <Card title="Invalid vehicle">
          <p className="text-sm text-slate-600">That vehicle link is not valid.</p>
          <Button className="mt-4" onClick={() => navigate('/vehicles')}>
            Back to vehicles
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vehicle record"
        title={data ? data.plateNumber : 'Vehicle details'}
        description="Details and parking sessions returned by the backend."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={vehicle.isFetching && !vehicle.detail.isLoading}
              onClick={() => void vehicle.refetchAll()}
            >
              Refresh
            </Button>
            {canManage && data && (
              <Button
                leftIcon={<Pencil aria-hidden="true" className="h-4 w-4" />}
                onClick={() => navigate(`/vehicles/${data.vehicleId}/edit`)}
              >
                Edit vehicle
              </Button>
            )}
          </>
        }
      />

      <Button variant="ghost" onClick={() => navigate('/vehicles')}>
        Back to vehicles
      </Button>

      <DashboardSection
        title="Vehicle information"
        description="Registration and ownership reported by the backend"
        loading={vehicle.detail.isLoading}
        error={vehicle.detail.error}
        onRetry={() => void vehicle.detail.refetch()}
        empty={!data}
        emptyTitle="Vehicle not found"
        emptyMessage="No vehicle record was returned for this link."
        actions={
          data ? <Badge tone="info">{VEHICLE_TYPE_LABELS[data.vehicleType]}</Badge> : undefined
        }
      >
        {data && (
          <dl>
            <DetailRow label="Registration" value={data.plateNumber} />
            <DetailRow
              label="Owner ID"
              value={data.ownerId === null ? 'Unassigned' : String(data.ownerId)}
            />
            <DetailRow
              label="Make / model"
              value={[data.make, data.model].filter(Boolean).join(' ') || '—'}
            />
            <DetailRow label="Registered" value={formatDateTime(data.createdAt)} />
            <DetailRow label="Last updated" value={formatDateTime(data.updatedAt)} />
          </dl>
        )}
      </DashboardSection>

      <DashboardSection
        title="Parking history"
        description={`${formatCount(vehicle.history.data?.total)} sessions reported for this vehicle`}
        loading={vehicle.history.isLoading}
        error={vehicle.history.error}
        onRetry={() => void vehicle.history.refetch()}
        empty={vehicle.sessions.length === 0}
        emptyTitle="No parking sessions"
        emptyMessage="This vehicle has no parking sessions in the backend."
        bodyClassName="p-0"
      >
        <DataTable
          columns={sessionColumns}
          data={vehicle.sessions}
          getRowId={(row) => row.sessionId}
          caption="Parking sessions for this vehicle"
        />
      </DashboardSection>
    </div>
  );
}
