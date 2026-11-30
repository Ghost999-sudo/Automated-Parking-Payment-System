import { navItems } from '@/app/navigation/navItems';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/features/auth/authContext';
import { getLandingPath } from '@/features/auth/permissions';
import { Outlet, useLocation } from 'react-router-dom';

export function AuthenticatedLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) {
    return null;
  }

  const currentItem = [...navItems]
    .filter((item) => item.path !== '/' && item.roles.includes(user.role))
    .sort((a, b) => b.path.length - a.path.length)
    .find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));

  const breadcrumbs = currentItem
    ? [{ label: 'Home', to: getLandingPath(user.role) }, { label: currentItem.label }]
    : undefined;

  return (
    <AppShell
      user={{ name: user.fullName, email: user.email, role: user.role }}
      title={currentItem?.label}
      breadcrumbs={breadcrumbs}
    >
      <Outlet />
    </AppShell>
  );
}
