import type { BreadcrumbItem } from '@/components/common/Breadcrumb';
import { Drawer } from '@/components/common/Drawer';
import { useState, type ReactNode } from 'react';
import { PageContainer } from './PageContainer';
import { Sidebar } from './Sidebar';
import { SidebarContent } from './SidebarContent';
import { Topbar } from './Topbar';
import type { ShellUser } from './types';

export interface AppShellProps {
  user: ShellUser;
  title?: string;
  breadcrumbs?: BreadcrumbItem[];
  children: ReactNode;
}

export function AppShell({ user, title, breadcrumbs, children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface-muted">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-toast focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-900 print:hidden"
      >
        Skip to main content
      </a>

      <div className="print:hidden">
        <Sidebar user={user} />
      </div>

      <div className="print:hidden">
        <Drawer
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          title="Navigation"
          side="left"
          showClose={false}
          className="w-80 max-w-[85vw] border-0 bg-brand-950 p-0 text-brand-100"
        >
          <SidebarContent user={user} onNavigate={() => setMobileNavOpen(false)} />
        </Drawer>
      </div>

      <div className="lg:pl-64 print:pl-0">
        <div className="print:hidden">
          <Topbar
            user={user}
            title={title}
            breadcrumbs={breadcrumbs}
            onOpenMobileNav={() => setMobileNavOpen(true)}
          />
        </div>
        <main id="main-content" tabIndex={-1}>
          <PageContainer>{children}</PageContainer>
        </main>
      </div>
    </div>
  );
}
