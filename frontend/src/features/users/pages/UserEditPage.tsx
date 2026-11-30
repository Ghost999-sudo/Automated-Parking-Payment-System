import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { getErrorMessages, getFieldErrors } from '@/lib/api/errors';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { UserForm } from '../components/UserForm';
import { useUser } from '../hooks/useUser';
import { userService } from '../services/userService';
import type { UpdateUserRequest } from '../types';
import { userServerMessage } from '../utils/errors';
import { toUserFormValues } from '../utils/validation';

export function UserEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = Number(id);
  const validId = Number.isInteger(userId) && userId > 0 ? userId : null;
  const userQuery = useUser(validId);

  const update = useMutation({
    mutationFn: (values: UpdateUserRequest) => userService.update(validId as number, values),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      navigate(`/users/${updated.userId}`);
    },
  });

  const fieldErrors = getFieldErrors(update.error);
  const serverMessage = update.error
    ? (getErrorMessages(update.error)[0] ??
      userServerMessage(update.error, 'The user could not be updated.'))
    : null;
  const initialValues = useMemo(
    () => (userQuery.data ? toUserFormValues(userQuery.data) : undefined),
    [userQuery.data],
  );

  if (!validId) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="User management" title="Edit user" />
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
        eyebrow="User management"
        title="Edit user"
        description="Update backend-supported profile fields. Status changes are made from the user detail page."
      />

      <Button variant="ghost" onClick={() => navigate(`/users/${validId}`)}>
        Back to user
      </Button>

      <DashboardSection
        title="Account details"
        description="Profile and access fields returned by the backend"
        loading={userQuery.isLoading}
        error={userQuery.error}
        onRetry={() => void userQuery.refetch()}
        empty={userQuery.isSuccess && !userQuery.data}
        emptyTitle="User not found"
        emptyMessage="The requested user could not be loaded."
      >
        {initialValues && (
          <UserForm
            mode="edit"
            initialValues={initialValues}
            submitLabel="Save changes"
            submitting={update.isPending}
            serverMessage={serverMessage}
            fieldErrors={fieldErrors}
            onSubmit={(values) => update.mutate(values as UpdateUserRequest)}
            onCancel={() => navigate(`/users/${validId}`)}
          />
        )}
      </DashboardSection>
    </div>
  );
}
