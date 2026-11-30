import { Badge, type BadgeTone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { humanizeStatus } from '@/features/dashboard/utils/status';
import { useAuth } from '@/features/auth/authContext';
import { ROLE_LABELS } from '@/lib/auth/roles';
import { formatDateTime } from '@/lib/format';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Power, RefreshCw, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUser } from '../hooks/useUser';
import { userService } from '../services/userService';
import type { UserStatus } from '../types';
import { userServerMessage } from '../utils/errors';

const statusTones: Record<UserStatus, BadgeTone> = {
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

export function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const userId = Number(id);
  const validId = Number.isInteger(userId) && userId > 0 ? userId : null;
  const userQuery = useUser(validId);
  const data = userQuery.data;
  const [confirmStatus, setConfirmStatus] = useState<UserStatus | null>(null);

  const statusMutation = useMutation({
    mutationFn: (status: UserStatus) => userService.changeStatus(validId as number, { status }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['users'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  const isSelf = currentUser?.userId === validId;
  const nextStatus: UserStatus | null = data
    ? data.status === 'ACTIVE'
      ? 'INACTIVE'
      : 'ACTIVE'
    : null;

  if (!validId) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="User account" title="User details" />
        <Card title="Invalid user link">
          <p className="text-sm text-slate-600">That user link is not valid.</p>
          <Button className="mt-4" onClick={() => navigate('/users')}>
            Back to users
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="User account"
        title={data?.fullName ?? 'User details'}
        description="Backend-reported profile and administrative status."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={userQuery.isFetching && !userQuery.isLoading}
              onClick={() => void userQuery.refetch()}
            >
              Refresh
            </Button>
            {data && (
              <Button variant="secondary" onClick={() => navigate(`/users/${data.userId}/edit`)}>
                Edit user
              </Button>
            )}
          </>
        }
      />

      <Button variant="ghost" onClick={() => navigate('/users')}>
        Back to users
      </Button>

      <DashboardSection
        title="User information"
        description="Only fields returned by the backend are shown."
        loading={userQuery.isLoading}
        error={userQuery.error}
        onRetry={() => void userQuery.refetch()}
        empty={userQuery.isSuccess && !data}
        emptyTitle="User not found"
        emptyMessage="No user record was returned for this link."
        actions={
          data ? (
            <>
              <Badge tone={statusTones[data.status]} dot>
                {humanizeStatus(data.status)}
              </Badge>
              <Badge tone="info">{ROLE_LABELS[data.role]}</Badge>
            </>
          ) : undefined
        }
      >
        {data && (
          <dl>
            <DetailRow label="User ID" value={`#${data.userId}`} />
            <DetailRow label="Full name" value={data.fullName} />
            <DetailRow label="Email" value={data.email} />
            <DetailRow label="Phone" value={data.phone ?? 'Not provided'} />
            <DetailRow label="Role" value={ROLE_LABELS[data.role]} />
            <DetailRow label="Status" value={humanizeStatus(data.status)} />
            <DetailRow label="Created at" value={formatDateTime(data.createdAt)} />
            <DetailRow label="Updated at" value={formatDateTime(data.updatedAt)} />
          </dl>
        )}
      </DashboardSection>

      {data && nextStatus && (
        <Card
          title="Account status"
          description="Status changes are sent to the backend user endpoint."
        >
          {isSelf && nextStatus === 'INACTIVE' ? (
            <div className="rounded-control border border-brand-100 bg-brand-50/70 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-brand-900">
                <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                Current account
              </p>
              <p className="mt-1 text-sm text-slate-600">
                You cannot deactivate the account currently signed in from this screen.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                {nextStatus === 'INACTIVE'
                  ? 'Deactivating prevents the user from signing in. Historical records are preserved by the backend.'
                  : 'Reactivating allows this account to sign in again if credentials are valid.'}
              </p>
              <Button
                variant={nextStatus === 'INACTIVE' ? 'danger' : 'secondary'}
                leftIcon={
                  nextStatus === 'INACTIVE' ? (
                    <Power aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                  )
                }
                loading={statusMutation.isPending}
                disabled={statusMutation.isPending}
                onClick={() => setConfirmStatus(nextStatus)}
              >
                {nextStatus === 'INACTIVE' ? 'Deactivate user' : 'Activate user'}
              </Button>
              {statusMutation.error && (
                <p
                  role="alert"
                  className="rounded-control border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm text-danger-700"
                >
                  {userServerMessage(statusMutation.error, 'The user status could not be updated.')}
                </p>
              )}
            </div>
          )}

          <Modal
            open={confirmStatus !== null}
            onClose={() => setConfirmStatus(null)}
            title={confirmStatus === 'INACTIVE' ? 'Deactivate this user?' : 'Activate this user?'}
            description="Confirm the status change. The backend remains authoritative."
            footer={
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => setConfirmStatus(null)}>
                  Cancel
                </Button>
                <Button
                  variant={confirmStatus === 'INACTIVE' ? 'danger' : 'secondary'}
                  loading={statusMutation.isPending}
                  disabled={statusMutation.isPending}
                  onClick={() => {
                    const status = confirmStatus;
                    setConfirmStatus(null);
                    if (status) statusMutation.mutate(status);
                  }}
                >
                  {confirmStatus === 'INACTIVE' ? 'Deactivate user' : 'Activate user'}
                </Button>
              </div>
            }
          >
            <p className="text-sm text-slate-600">
              {confirmStatus === 'INACTIVE'
                ? `This will prevent ${data.fullName} from signing in while the account is inactive.`
                : `This will allow ${data.fullName} to sign in again if their credentials are valid.`}
            </p>
          </Modal>
        </Card>
      )}
    </div>
  );
}
