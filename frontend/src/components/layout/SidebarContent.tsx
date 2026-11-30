import { getNavigationForRole, type NavItem } from '@/app/navigation/navItems';
import { ROLE_LABELS } from '@/lib/auth/roles';
import { cn } from '@/utils/cn';
import { CarFront } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import type { ShellUser } from './types';

export interface SidebarContentProps {
  user: ShellUser;
  onNavigate?: () => void;
}

const itemStyles = {
  base: 'relative flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
  active:
    'bg-brand-800/80 text-white before:absolute before:left-0 before:top-1/2 before:h-6 before:w-[3px] before:-translate-y-1/2 before:rounded-r-full before:bg-brand-300',
  idle: 'text-brand-100/80 hover:bg-white/5 hover:text-white',
};

function NavigationItem({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const isActive =
    item.path === '/'
      ? pathname === '/'
      : pathname === item.path || pathname.startsWith(`${item.path}/`);

  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      aria-current={isActive ? 'page' : undefined}
      className={cn(itemStyles.base, isActive ? itemStyles.active : itemStyles.idle)}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </NavLink>
  );
}

export function SidebarContent({ user, onNavigate }: SidebarContentProps) {
  const sections = getNavigationForRole(user.role);

  return (
    <div className="flex h-full flex-col bg-brand-950 text-brand-50">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control border border-white/15 bg-brand-700 text-white">
          <CarFront aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">Automated Parking System</p>
          <p className="truncate text-xs text-brand-200">Parking Management Platform</p>
        </div>
      </div>

      <nav aria-label="Primary" className="app-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.group} className="mb-5">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-brand-300">
              {section.group}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => (
                <NavigationItem key={item.id} item={item} onNavigate={onNavigate} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 px-5 py-4">
        <p className="text-[11px] uppercase tracking-widest text-brand-300">Current role</p>
        <p className="mt-1 truncate text-sm font-semibold text-white">{ROLE_LABELS[user.role]}</p>
      </div>
    </div>
  );
}
