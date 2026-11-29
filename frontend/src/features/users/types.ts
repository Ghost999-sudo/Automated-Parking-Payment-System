import type { UserStatus } from '@/features/auth/types';
import type { UserRole } from '@/lib/auth/roles';

export type { UserRole, UserStatus };

export interface UserResponse {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CreateUserRequest {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
}

export interface UserStatusRequest {
  status: UserStatus;
}

export interface UserFormValues {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole | '';
  status: UserStatus;
}

export const USER_ROLES: readonly UserRole[] = ['ADMIN', 'ATTENDANT', 'OWNER'];
export const USER_STATUSES: readonly UserStatus[] = ['ACTIVE', 'INACTIVE'];
