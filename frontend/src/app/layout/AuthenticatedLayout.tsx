import { navItems } from '@/app/navigation/navItems';
import { AppShell } from '@/components/layout/AppShell';
import { useAuth } from '@/features/auth/authContext';
import { Outlet, useLocation } from 'react-router-dom';

export function AuthenticatedLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  if (!user) {
    return null;
  }

  const currentItem = navItems.find((item) => item.path === pathname && item.available);
  const breadcrumbs =
    currentItem && currentItem.path !== '/'
      ? [{ label: 'Foundation', to: '/' }, { label: currentItem.label }]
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
