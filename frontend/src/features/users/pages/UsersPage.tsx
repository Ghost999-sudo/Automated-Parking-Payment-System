import { Badge, type BadgeTone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { DashboardStats } from '@/features/dashboard/components/DashboardStats';
import { humanizeStatus } from '@/features/dashboard/utils/status';
import { ROLE_LABELS } from '@/lib/auth/roles';
import { formatCount, formatDateTime } from '@/lib/format';
import { CheckCircle2, Plus, Power, RefreshCw, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { USER_PAGE_SIZE } from '../services/userService';
import { useUsers } from '../hooks/useUsers';
import type { UserResponse, UserStatus } from '../types';

const statusTones: Record<UserStatus, BadgeTone> = {
  ACTIVE: 'success',
  INACTIVE: 'neutral',
};

export function UsersPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const { users, items } = useUsers({ page });

  const columns: DataTableColumn<UserResponse>[] = [
    { id: 'name', header: 'Name', cell: (row) => <strong>{row.fullName}</strong> },
    { id: 'email', header: 'Email', cell: (row) => row.email },
    { id: 'phone', header: 'Phone', cell: (row) => row.phone ?? '—' },
    { id: 'role', header: 'Role', cell: (row) => ROLE_LABELS[row.role] },
    {
      id: 'status',
      header: 'Status',
      cell: (row) => (
        <Badge tone={statusTones[row.status]} dot>
          {humanizeStatus(row.status)}
        </Badge>
      ),
    },
    { id: 'created', header: 'Created', cell: (row) => formatDateTime(row.createdAt) },
    {
      id: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => navigate(`/users/${row.userId}`)}>
            View
          </Button>
          <Button size="sm" variant="ghost" onClick={() => navigate(`/users/${row.userId}/edit`)}>
            Edit
          </Button>
        </div>
      ),
    },
  ];

  const total = users.data?.total;
  const activeOnPage = users.data ? items.filter((item) => item.status === 'ACTIVE').length : null;
  const inactiveOnPage = users.data ? items.length - (activeOnPage ?? 0) : null;

  const stats = [
    {
      label: 'Total users',
      value: formatCount(total),
      hint: 'Accounts reported by the backend',
      icon: Users,
      tone: 'success' as const,
    },
    {
      label: 'Active on this page',
      value: formatCount(activeOnPage),
      hint: `Of ${formatCount(items.length)} rows shown`,
      icon: CheckCircle2,
      tone: 'success' as const,
    },
    {
      label: 'Inactive on this page',
      value: formatCount(inactiveOnPage),
      hint: 'Current page only',
      icon: Power,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Management"
        title="Users"
        description="Admin-only accounts reported by the backend user endpoints."
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
              loading={users.isFetching && !users.isLoading}
              onClick={() => void users.refetch()}
            >
              Refresh
            </Button>
            <Button
              leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
              onClick={() => navigate('/users/new')}
            >
              Create user
            </Button>
          </>
        }
      />

      <DashboardStats
        stats={stats}
        loading={users.isLoading}
        error={undefined}
        onRetry={() => void users.refetch()}
      />

      <DashboardSection
        title="User accounts"
        description={`${formatCount(total)} users reported by the backend`}
        loading={users.isLoading}
        error={users.error}
        onRetry={() => void users.refetch()}
        empty={users.isSuccess && items.length === 0}
        emptyTitle="No users found"
        emptyMessage="The backend did not return any user accounts for this page."
        bodyClassName="p-0"
      >
        <DataTable columns={columns} data={items} getRowId={(row) => row.userId} caption="Users" />
        {total !== undefined && total > USER_PAGE_SIZE && (
          <Pagination
            page={page + 1}
            pageSize={USER_PAGE_SIZE}
            total={total}
            onPageChange={(next) => setPage(next - 1)}
          />
        )}
      </DashboardSection>
    </div>
  );
}
