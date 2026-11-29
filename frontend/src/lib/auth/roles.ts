export const USER_ROLES = ['ADMIN', 'ATTENDANT', 'OWNER'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Administrator',
  ATTENDANT: 'Attendant',
  OWNER: 'Vehicle owner',
};
