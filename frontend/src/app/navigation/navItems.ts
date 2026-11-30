import {
  BarChart3,
  Car,
  CreditCard,
  LayoutDashboard,
  Palette,
  Ticket,
  Users,
  Wallet,
  Building2,
  ClipboardList,
  type LucideIcon,
} from 'lucide-react';
import type { UserRole } from '@/lib/auth/roles';

export type NavigationGroup =
  'Overview' | 'Operations' | 'Management' | 'Financial' | 'Insights' | 'Personal';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  roles: readonly UserRole[];
  icon: LucideIcon;
  group: NavigationGroup;
  groupByRole?: Partial<Record<UserRole, NavigationGroup>>;
}

const allRoles: readonly UserRole[] = ['ADMIN', 'ATTENDANT', 'OWNER'];
const staffRoles: readonly UserRole[] = ['ADMIN', 'ATTENDANT'];

export const navItems: NavItem[] = [
  {
    id: 'admin-dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    roles: staffRoles,
    icon: LayoutDashboard,
    group: 'Overview',
  },
  {
    id: 'owner-dashboard',
    label: 'My Dashboard',
    path: '/my-dashboard',
    roles: ['OWNER'],
    icon: LayoutDashboard,
    group: 'Overview',
  },
  ...(import.meta.env.DEV
    ? [
        {
          id: 'design-system',
          label: 'Design System',
          path: '/design-system',
          roles: allRoles,
          icon: Palette,
          group: 'Overview' as const,
        },
      ]
    : []),
  {
    id: 'operations',
    label: 'Parking Operations',
    path: '/operations',
    roles: staffRoles,
    icon: Car,
    group: 'Operations',
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    path: '/vehicles',
    roles: allRoles,
    icon: ClipboardList,
    group: 'Operations',
    groupByRole: { OWNER: 'Personal' },
  },
  {
    id: 'tickets',
    label: 'Tickets',
    path: '/tickets',
    roles: staffRoles,
    icon: Ticket,
    group: 'Operations',
  },
  {
    id: 'checkout',
    label: 'Checkout',
    path: '/checkout',
    roles: staffRoles,
    icon: CreditCard,
    group: 'Operations',
  },
  {
    id: 'parking-lots',
    label: 'Parking Lots',
    path: '/parking-lots',
    roles: staffRoles,
    icon: Building2,
    group: 'Management',
  },
  {
    id: 'users',
    label: 'Users',
    path: '/users',
    roles: ['ADMIN'],
    icon: Users,
    group: 'Management',
  },
  {
    id: 'payments',
    label: 'Payments',
    path: '/payments',
    roles: allRoles,
    icon: CreditCard,
    group: 'Financial',
    groupByRole: { OWNER: 'Personal' },
  },
  {
    id: 'wallet',
    label: 'My Wallet',
    path: '/wallet',
    roles: ['OWNER'],
    icon: Wallet,
    group: 'Personal',
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/reports',
    roles: staffRoles,
    icon: BarChart3,
    group: 'Insights',
  },
];

const groupOrder: NavigationGroup[] = [
  'Overview',
  'Operations',
  'Management',
  'Financial',
  'Insights',
  'Personal',
];

export interface NavigationSection {
  group: NavigationGroup;
  items: NavItem[];
}

export function getNavigationForRole(role: UserRole): NavigationSection[] {
  const items = navItems.filter((item) => item.roles.includes(role));

  return groupOrder
    .map((group) => ({
      group,
      items: items.filter((item) => (item.groupByRole?.[role] ?? item.group) === group),
    }))
    .filter((section) => section.items.length > 0);
}
