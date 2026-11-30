import { Badge, type BadgeTone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { useAuth } from '@/features/auth/authContext';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { DashboardStats } from '@/features/dashboard/components/DashboardStats';
import { sessionColumns } from '@/features/dashboard/components/dashboardColumns';
import { apiErrorMessage } from '@/lib/api/errors';
import { formatCount, formatDateTime } from '@/lib/format';
import { Activity, CarFront, CheckCircle2, Pencil, Power, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useParkingLotActions } from '../hooks/useParkingLotActions';
import { useParkingLotDetail } from '../hooks/useParkingLotDetail';
import type { ParkingLotStatus } from '../types';

const statusTones: Record<ParkingLotStatus, BadgeTone> = {
  ACTIVE: 'success',
  INACTIVE: 'neutral',
};

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-border py-3 last:border-0 sm:grid sm:grid-cols-3 sm:gap-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm text-ink-900 sm:col-span-2 sm:mt-0">{value}</dd>
    </div>
  );
}

export function ParkingLotDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const parsedId = Number(id);
  const lotId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;
  const isAdmin = user?.role === 'ADMIN';
  const facility = useParkingLotDetail(lotId);
  const actions = useParkingLotActions();
  const [pendingStatus, setPendingStatus] = useState<ParkingLotStatus | null>(null);

  const lot = facility.detail.data;
  const occupancy = facility.occupancy.data;
  const stats = occupancy
    ? [
        {
          label: 'Total capacity',
          value: formatCount(occupancy.totalCapacity),
          hint: 'Spaces in this facility',
          icon: CarFront,
        },
        {
          label: 'Occupied spaces',
          value: formatCount(occupancy.occupiedSpaces),
          hint: 'Active and awaiting payment',
          icon: Activity,
          tone: 'warning' as const,
        },
        {
          label: 'Available spaces',
          value: formatCount(occupancy.availableSpaces),
          hint: 'Reported by the backend',
          icon: CheckCircle2,
          tone: 'success' as const,
        },
      ]
    : [];

  const confirmStatusChange = () => {
    if (lotId === null || !lot || !pendingStatus) return;

    actions.update.mutate(
      {
        lotId,
        values: {
          lotName: lot.lotName,
          location: lot.location,
          totalCapacity: lot.totalCapacity,
          status: pendingStatus,
        },
      },
      { onSuccess: () => setPendingStatus(null) },
    );
  };

  if (lotId === null) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Parking facility" title="Parking facility" />
        <Card title="Invalid facility">
          <p className="text-sm text-slate-600">That parking facility link is not valid.</p>
          <Button className="mt-4" onClick={() => navigate('/parking-lots')}>
            Back to parking lots
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Parking facility"
        title={lot ? lot.lotName : 'Parking facility'}
        description="Facility details, current occupancy and associated parking sessions."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={facility.isFetching && !facility.detail.isLoading}
              onClick={() => void facility.refetchAll()}
            >
              Refresh
            </Button>
            {isAdmin && lot && (
              <>
                <Button
                  variant="secondary"
                  leftIcon={<Pencil aria-hidden="true" className="h-4 w-4" />}
                  onClick={() => navigate(`/parking-lots/${lotId}/edit`)}
                >
                  Edit facility
                </Button>
                <Button
                  variant={lot.status === 'ACTIVE' ? 'danger' : 'primary'}
                  leftIcon={<Power aria-hidden="true" className="h-4 w-4" />}
                  disabled={actions.update.isPending}
                  onClick={() => setPendingStatus(lot.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE')}
                >
                  {lot.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                </Button>
              </>
            )}
          </>
        }
      />

      <Button variant="ghost" onClick={() => navigate('/parking-lots')}>
        Back to parking lots
      </Button>

      <DashboardSection
        title="Facility information"
        description="Facility record reported by the backend"
        loading={facility.detail.isLoading}
        error={facility.detail.error}
        onRetry={() => void facility.detail.refetch()}
        empty={!lot}
        emptyTitle="Facility not found"
        emptyMessage="No facility record was returned for this link."
        actions={
          lot ? (
            <Badge tone={statusTones[lot.status]} dot>
              {lot.status === 'ACTIVE' ? 'Active' : 'Inactive'}
            </Badge>
          ) : undefined
        }
      >
        {lot && (
          <dl>
            <DetailRow label="Facility" value={lot.lotName} />
            <DetailRow label="Location" value={lot.location} />
            <DetailRow label="Capacity" value={formatCount(lot.totalCapacity)} />
            <DetailRow label="Created" value={formatDateTime(lot.createdAt)} />
            <DetailRow label="Last updated" value={formatDateTime(lot.updatedAt)} />
          </dl>
        )}
      </DashboardSection>

      <DashboardStats
        stats={stats}
        loading={facility.occupancy.isLoading}
        error={facility.occupancy.error}
        onRetry={() => void facility.occupancy.refetch()}
      />
      <p className="mt-1 text-xs text-slate-500">
        Occupancy counts ACTIVE and AWAITING_PAYMENT sessions reported by the backend.
      </p>

      <DashboardSection
        title="Associated parking activity"
        description={`${formatCount(facility.activity.data?.totalSessions)} sessions reported for this facility`}
        loading={facility.activity.isLoading}
        error={facility.activity.error}
        onRetry={() => void facility.activity.refetch()}
        empty={facility.sessions.length === 0}
        emptyTitle="No parking sessions"
        emptyMessage="The backend has no sessions recorded for this facility."
        bodyClassName="p-0"
      >
        <DataTable
          columns={sessionColumns}
          data={facility.sessions}
          getRowId={(row) => row.sessionId}
          caption="Parking sessions for this facility"
        />
      </DashboardSection>

      <Modal
        open={pendingStatus !== null}
        onClose={() => setPendingStatus(null)}
        title={pendingStatus === 'INACTIVE' ? 'Deactivate facility?' : 'Activate facility?'}
        description="The backend applies this change through the full facility update. Existing sessions are not closed by this action."
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setPendingStatus(null)}>
              Cancel
            </Button>
            <Button
              variant={pendingStatus === 'INACTIVE' ? 'danger' : 'primary'}
              loading={actions.update.isPending}
              onClick={confirmStatusChange}
            >
              Confirm
            </Button>
          </div>
        }
      >
        <p className="text-sm text-slate-600">
          {pendingStatus === 'INACTIVE'
            ? 'New check-ins will be rejected while this facility is inactive.'
            : 'New check-ins will be allowed again, subject to backend capacity and pricing rules.'}
        </p>
        {actions.update.error && (
          <p role="alert" className="mt-3 text-sm text-danger-700">
            {apiErrorMessage(actions.update.error, 'The status could not be changed.')}
          </p>
        )}
      </Modal>
    </div>
  );
}
