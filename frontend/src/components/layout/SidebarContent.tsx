import { getNavigationForRole, type NavItem } from '@/app/navigation/navItems';
import { Badge } from '@/components/common/Badge';
import { ROLE_LABELS } from '@/lib/auth/roles';
import { cn } from '@/utils/cn';
import { Car } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import type { ShellUser } from './types';

export interface SidebarContentProps {
  user: ShellUser;
  onNavigate?: () => void;
}

const itemStyles = {
  base: 'flex items-center gap-3 rounded-control px-3 py-2.5 text-sm font-medium transition-colors',
  active: 'bg-brand-600/20 text-white',
  idle: 'text-slate-300 hover:bg-white/5 hover:text-white',
  disabled: 'cursor-not-allowed text-slate-500',
};

function NavigationItem({ item, onNavigate }: { item: NavItem; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const Icon = item.icon;
  const isActive =
    item.path === '/'
      ? pathname === '/'
      : pathname === item.path || pathname.startsWith(`${item.path}/`);

  const content = (
    <>
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
      {!item.available && (
        <Badge tone="neutral" className="ml-auto px-1.5 py-0.5 text-[10px]">
          {item.phase ?? 'Soon'}
        </Badge>
      )}
    </>
  );

  if (!item.available) {
    return (
      <span
        aria-disabled="true"
        title={`Available in ${item.phase ?? 'a future phase'}`}
        className={cn(itemStyles.base, itemStyles.disabled)}
      >
        {content}
      </span>
    );
  }

  return (
    <NavLink
      to={item.path}
      end={item.path === '/'}
      onClick={onNavigate}
      className={cn(itemStyles.base, isActive ? itemStyles.active : itemStyles.idle)}
    >
      {content}
    </NavLink>
  );
}

export function SidebarContent({ user, onNavigate }: SidebarContentProps) {
  const sections = getNavigationForRole(user.role);

  return (
    <div className="flex h-full flex-col bg-ink-950 text-slate-200">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-600 text-white">
          <Car aria-hidden="true" className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">Parking Ops</p>
          <p className="truncate text-xs text-slate-400">Management console</p>
        </div>
      </div>

      <nav aria-label="Primary" className="app-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.group} className="mb-5">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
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
        <p className="text-[11px] uppercase tracking-widest text-slate-500">Current role</p>
        <p className="mt-1 truncate text-sm font-semibold text-white">{ROLE_LABELS[user.role]}</p>
      </div>
    </div>
  );
}
