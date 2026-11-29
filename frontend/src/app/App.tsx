import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { RoleLandingRedirect } from '@/features/auth/components/RoleLandingRedirect';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { OwnerDashboardPage } from '@/features/dashboard/pages/OwnerDashboardPage';
import { StaffDashboardPage } from '@/features/dashboard/pages/StaffDashboardPage';
import { Route, Routes } from 'react-router-dom';
import { AuthenticatedLayout } from './layout/AuthenticatedLayout';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout />}>
          <Route path="/" element={<RoleLandingRedirect />} />

          <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'ATTENDANT']} />}>
            <Route path="/dashboard" element={<StaffDashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['OWNER']} />}>
            <Route path="/my-dashboard" element={<OwnerDashboardPage />} />
          </Route>

          {import.meta.env.DEV && <Route path="/design-system" element={<DesignSystemPage />} />}
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
