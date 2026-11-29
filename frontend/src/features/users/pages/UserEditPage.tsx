import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { getErrorMessages, getFieldErrors } from '@/lib/api/errors';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="User management"
        title="Edit user"
        description="Update backend-supported profile fields. Password and status have dedicated backend flows."
      />

      <DashboardSection
        title="Account details"
        loading={userQuery.isLoading}
        error={userQuery.error}
        onRetry={() => void userQuery.refetch()}
        empty={userQuery.isSuccess && !userQuery.data}
        emptyTitle="User not found"
        emptyMessage="The requested user could not be loaded."
      >
        {userQuery.data && (
          <Card>
            <UserForm
              mode="edit"
              initialValues={toUserFormValues(userQuery.data)}
              submitLabel="Save changes"
              submitting={update.isPending}
              serverMessage={serverMessage}
              fieldErrors={fieldErrors}
              onSubmit={(values) => update.mutate(values as UpdateUserRequest)}
              onCancel={() => navigate(`/users/${userQuery.data?.userId}`)}
            />
          </Card>
        )}
      </DashboardSection>
    </div>
  );
}
