import type { UserRole, UserStatus } from '../types';
import type { CreateUserRequest, UpdateUserRequest, UserFormValues } from '../types';

export interface UserFieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanOptional(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

export function validateUserForm(values: UserFormValues, mode: 'create' | 'edit'): UserFieldErrors {
  const errors: UserFieldErrors = {};

  if (!values.fullName.trim()) errors.fullName = 'Full name is required.';

  const email = values.email.trim();
  if (!email) errors.email = 'Email is required.';
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Enter a valid email address.';

  if (values.phone.trim().length > 20) {
    errors.phone = 'Phone number must be 20 characters or fewer.';
  }

  if (mode === 'create') {
    const password = values.password;
    if (!password.trim()) errors.password = 'Password is required.';
    else if (password.length < 8 || password.length > 72) {
      errors.password = 'Password must be between 8 and 72 characters.';
    }
  }

  if (!values.role) errors.role = 'Role is required.';

  return errors;
}

export function toCreateUserRequest(values: UserFormValues): CreateUserRequest {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: cleanOptional(values.phone),
    password: values.password,
    role: values.role as UserRole,
  };
}

export function toUpdateUserRequest(values: UserFormValues): UpdateUserRequest {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    phone: cleanOptional(values.phone),
    role: values.role as UserRole,
  };
}

export function toUserFormValues(user: {
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
}): UserFormValues {
  return {
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? '',
    password: '',
    role: user.role,
    status: user.status,
  };
}
