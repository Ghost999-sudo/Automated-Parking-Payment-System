import { describe, expect, it } from 'vitest';
import {
  toCreateUserRequest,
  toUpdateUserRequest,
  toUserFormValues,
  validateUserForm,
} from './validation';

const base = {
  fullName: 'Test User',
  email: 'test@example.com',
  phone: '0700000000',
  password: 'password123',
  role: 'OWNER' as const,
  status: 'ACTIVE' as const,
};

describe('user validation', () => {
  it('requires create fields and validates password length', () => {
    expect(
      validateUserForm({ ...base, fullName: '', email: '', password: '', role: '' }, 'create'),
    ).toEqual({
      fullName: 'Full name is required.',
      email: 'Email is required.',
      password: 'Password is required.',
      role: 'Role is required.',
    });
    expect(validateUserForm({ ...base, password: 'short' }, 'create').password).toBe(
      'Password must be between 8 and 72 characters.',
    );
  });

  it('does not require password on edit', () => {
    expect(validateUserForm({ ...base, password: '' }, 'edit')).toEqual({});
  });

  it('maps form values to backend contracts', () => {
    expect(toCreateUserRequest({ ...base, phone: ' 0712 ' })).toEqual({
      fullName: 'Test User',
      email: 'test@example.com',
      phone: '0712',
      password: 'password123',
      role: 'OWNER',
    });
    expect(toUpdateUserRequest({ ...base, phone: ' ' })).toEqual({
      fullName: 'Test User',
      email: 'test@example.com',
      phone: undefined,
      role: 'OWNER',
    });
  });

  it('maps backend user to form values', () => {
    expect(
      toUserFormValues({
        fullName: 'A',
        email: 'a@b.com',
        phone: null,
        role: 'ADMIN',
        status: 'INACTIVE',
      }),
    ).toMatchObject({ phone: '', password: '', role: 'ADMIN', status: 'INACTIVE' });
  });
});
