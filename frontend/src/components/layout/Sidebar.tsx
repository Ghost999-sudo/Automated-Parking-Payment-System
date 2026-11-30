import { SidebarContent } from './SidebarContent';
import type { ShellUser } from './types';

export interface SidebarProps {
  user: ShellUser;
}

export function Sidebar({ user }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-sidebar hidden w-64 border-r border-brand-900 bg-brand-950 lg:flex">
      <SidebarContent user={user} />
    </aside>
  );
}
