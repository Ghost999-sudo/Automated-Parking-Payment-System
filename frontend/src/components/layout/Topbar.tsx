import { Breadcrumb, type BreadcrumbItem } from '@/components/common/Breadcrumb';
import { IconButton } from '@/components/common/IconButton';
import { Menu } from 'lucide-react';
import { NotificationsMenu } from './NotificationsMenu';
import { ProfileMenu } from './ProfileMenu';
import type { ShellUser } from './types';

export interface TopbarProps {
  user: ShellUser;
  title?: string;
  breadcrumbs?: BreadcrumbItem[];
  onOpenMobileNav: () => void;
}

export function Topbar({ user, title, breadcrumbs, onOpenMobileNav }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
      <IconButton
        label="Open navigation"
        variant="ghost"
        className="lg:hidden"
        onClick={onOpenMobileNav}
        icon={<Menu className="h-5 w-5" />}
      />

      <div className="min-w-0 flex-1">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <Breadcrumb items={breadcrumbs} />
        ) : (
          <p className="truncate text-sm font-semibold text-ink-900">
            {title ?? 'Parking Operations'}
          </p>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <NotificationsMenu />
        <ProfileMenu user={user} />
      </div>
    </header>
  );
}
