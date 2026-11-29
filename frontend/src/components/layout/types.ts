import type { UserRole } from '@/lib/auth/roles';

export interface ShellUser {
  name: string;
  email: string;
  role: UserRole;
}
