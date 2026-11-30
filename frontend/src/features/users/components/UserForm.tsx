import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { ROLE_LABELS } from '@/lib/auth/roles';
import { useEffect, useState, type FormEvent } from 'react';
import type { UserFormValues } from '../types';
import { USER_ROLES } from '../types';
import {
  toCreateUserRequest,
  toUpdateUserRequest,
  validateUserForm,
  type UserFieldErrors,
} from '../utils/validation';

export interface UserFormProps {
  mode: 'create' | 'edit';
  initialValues: UserFormValues;
  submitLabel: string;
  submitting: boolean;
  serverMessage: string | null;
  fieldErrors: UserFieldErrors;
  onSubmit: (
    values: ReturnType<typeof toCreateUserRequest> | ReturnType<typeof toUpdateUserRequest>,
  ) => void;
  onCancel: () => void;
}

const roleOptions = USER_ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

export function UserForm({
  mode,
  initialValues,
  submitLabel,
  submitting,
  serverMessage,
  fieldErrors,
  onSubmit,
  onCancel,
}: UserFormProps) {
  const [values, setValues] = useState<UserFormValues>(initialValues);
  const [errors, setErrors] = useState<UserFieldErrors>({});

  useEffect(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  const setField = <K extends keyof UserFormValues>(field: K, value: UserFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateUserForm(values, mode);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    onSubmit(mode === 'create' ? toCreateUserRequest(values) : toUpdateUserRequest(values));
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit} noValidate>
      {serverMessage && (
        <p
          role="alert"
          className="rounded-control border border-danger-600/20 bg-danger-50 px-4 py-3 text-sm text-danger-700"
        >
          {serverMessage}
        </p>
      )}

      <section className="space-y-3">
        <div>
          <h3 className="text-eyebrow uppercase text-brand-700">Profile</h3>
          <p className="mt-1 text-xs text-slate-500">Details returned by the user endpoints.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Full name"
            value={values.fullName}
            onChange={(event) => setField('fullName', event.target.value)}
            autoComplete="name"
            error={errors.fullName ?? fieldErrors.fullName}
            required
          />
          <Input
            label="Email"
            type="email"
            value={values.email}
            onChange={(event) => setField('email', event.target.value)}
            autoComplete="email"
            error={errors.email ?? fieldErrors.email}
            required
          />
          <Input
            label="Phone"
            type="tel"
            value={values.phone}
            onChange={(event) => setField('phone', event.target.value)}
            autoComplete="tel"
            hint="Optional, 20 characters max."
            error={errors.phone ?? fieldErrors.phone}
          />
        </div>
      </section>

      <section className="space-y-3 border-t border-border pt-5">
        <div>
          <h3 className="text-eyebrow uppercase text-brand-700">Access</h3>
          <p className="mt-1 text-xs text-slate-500">
            {mode === 'create'
              ? 'Initial role and password for the new account.'
              : 'Role assigned to this account.'}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Role"
            value={values.role}
            onChange={(event) => setField('role', event.target.value as UserFormValues['role'])}
            options={roleOptions}
            placeholder="Select a role"
            error={errors.role ?? fieldErrors.role}
            required
          />
          {mode === 'create' && (
            <Input
              label="Password"
              type="password"
              value={values.password}
              onChange={(event) => setField('password', event.target.value)}
              autoComplete="new-password"
              hint="8 to 72 characters. Never stored in browser storage."
              error={errors.password ?? fieldErrors.password}
              required
            />
          )}
        </div>
      </section>

      <div className="flex flex-wrap gap-3 border-t border-border pt-5">
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
