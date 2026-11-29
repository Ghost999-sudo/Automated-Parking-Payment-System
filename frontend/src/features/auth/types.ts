import type { UserRole } from '@/lib/auth/roles';

export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface AuthUser {
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  user: AuthUser;
}
