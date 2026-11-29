import type { UserRole } from '@/lib/auth/roles';

export function getLandingPath(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
    case 'ATTENDANT':
      return '/dashboard';
    case 'OWNER':
      return '/my-dashboard';
  }
}
