import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { getErrorMessages, getFieldErrors } from '@/lib/api/errors';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { UserForm } from '../components/UserForm';
import { userService } from '../services/userService';
import type { CreateUserRequest, UserFormValues } from '../types';
import { userServerMessage } from '../utils/errors';

const emptyValues: UserFormValues = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  role: '',
  status: 'ACTIVE',
};

export function UserCreatePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const create = useMutation({
    mutationFn: (values: CreateUserRequest) => userService.create(values),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      navigate(`/users/${created.userId}`);
    },
  });

  const fieldErrors = getFieldErrors(create.error);
  const serverMessage = create.error
    ? (getErrorMessages(create.error)[0] ??
      userServerMessage(create.error, 'The user could not be created.'))
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="User management"
        title="Create user"
        description="Add an administrator, attendant or owner account through the backend."
      />

      <Button variant="ghost" onClick={() => navigate('/users')}>
        Back to users
      </Button>

      <Card
        title="Account details"
        description="Profile and access fields are validated before the request is sent."
      >
        <UserForm
          mode="create"
          initialValues={emptyValues}
          submitLabel="Create user"
          submitting={create.isPending}
          serverMessage={serverMessage}
          fieldErrors={fieldErrors}
          onSubmit={(values) => create.mutate(values as CreateUserRequest)}
          onCancel={() => navigate('/users')}
        />
      </Card>
    </div>
  );
}
