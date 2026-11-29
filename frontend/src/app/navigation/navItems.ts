import {
  BarChart3,
  Car,
  CreditCard,
  Home,
  LayoutDashboard,
  Palette,
  Tag,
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
  available: boolean;
  phase?: string;
}

const allRoles: readonly UserRole[] = ['ADMIN', 'ATTENDANT', 'OWNER'];
const staffRoles: readonly UserRole[] = ['ADMIN', 'ATTENDANT'];

export const navItems: NavItem[] = [
  {
    id: 'foundation',
    label: 'Foundation',
    path: '/',
    roles: allRoles,
    icon: Home,
    group: 'Overview',
    available: true,
  },
  {
    id: 'design-system',
    label: 'Design System',
    path: '/design-system',
    roles: allRoles,
    icon: Palette,
    group: 'Overview',
    available: import.meta.env.DEV,
    phase: 'Development preview',
  },
  {
    id: 'admin-dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    roles: staffRoles,
    icon: LayoutDashboard,
    group: 'Overview',
    available: false,
    phase: 'Phase 4',
  },
  {
    id: 'owner-dashboard',
    label: 'My Dashboard',
    path: '/my-dashboard',
    roles: ['OWNER'],
    icon: LayoutDashboard,
    group: 'Overview',
    available: false,
    phase: 'Phase 4',
  },
  {
    id: 'operations',
    label: 'Parking Operations',
    path: '/operations',
    roles: staffRoles,
    icon: Car,
    group: 'Operations',
    available: false,
    phase: 'Phase 6',
  },
  {
    id: 'vehicles',
    label: 'Vehicles',
    path: '/vehicles',
    roles: allRoles,
    icon: ClipboardList,
    group: 'Operations',
    available: false,
    phase: 'Phase 5',
  },
  {
    id: 'tickets',
    label: 'Tickets',
    path: '/tickets',
    roles: staffRoles,
    icon: Ticket,
    group: 'Operations',
    available: false,
    phase: 'Phase 6',
  },
  {
    id: 'parking-lots',
    label: 'Parking Lots',
    path: '/parking-lots',
    roles: staffRoles,
    icon: Building2,
    group: 'Management',
    available: false,
    phase: 'Phase 5',
  },
  {
    id: 'pricing',
    label: 'Pricing',
    path: '/pricing-rules',
    roles: staffRoles,
    icon: Tag,
    group: 'Management',
    available: false,
    phase: 'Phase 5',
  },
  {
    id: 'users',
    label: 'Users',
    path: '/users',
    roles: ['ADMIN'],
    icon: Users,
    group: 'Management',
    available: false,
    phase: 'Phase 9',
  },
  {
    id: 'payments',
    label: 'Payments',
    path: '/payments',
    roles: allRoles,
    icon: CreditCard,
    group: 'Financial',
    available: false,
    phase: 'Phase 8',
  },
  {
    id: 'wallet',
    label: 'My Wallet',
    path: '/wallet',
    roles: ['OWNER'],
    icon: Wallet,
    group: 'Personal',
    available: false,
    phase: 'Phase 8',
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/reports',
    roles: staffRoles,
    icon: BarChart3,
    group: 'Insights',
    available: false,
    phase: 'Phase 9',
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
      items: items.filter((item) => item.group === group),
    }))
    .filter((section) => section.items.length > 0);
}
