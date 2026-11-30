import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { AuthLoadingScreen } from '@/features/auth/components/AuthLoadingScreen';
import { RoleLandingRedirect } from '@/features/auth/components/RoleLandingRedirect';
import { Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthenticatedLayout } from './layout/AuthenticatedLayout';
import { NotFoundPage } from './pages/NotFoundPage';

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);
const CheckoutPage = lazy(() =>
  import('@/features/checkout/pages/CheckoutPage').then((module) => ({
    default: module.CheckoutPage,
  })),
);
const OwnerDashboardPage = lazy(() =>
  import('@/features/dashboard/pages/OwnerDashboardPage').then((module) => ({
    default: module.OwnerDashboardPage,
  })),
);
const StaffDashboardPage = lazy(() =>
  import('@/features/dashboard/pages/StaffDashboardPage').then((module) => ({
    default: module.StaffDashboardPage,
  })),
);
const ParkingLotDetailPage = lazy(() =>
  import('@/features/parking-lots/pages/ParkingLotDetailPage').then((module) => ({
    default: module.ParkingLotDetailPage,
  })),
);
const ParkingLotFormPage = lazy(() =>
  import('@/features/parking-lots/pages/ParkingLotFormPage').then((module) => ({
    default: module.ParkingLotFormPage,
  })),
);
const ParkingLotsPage = lazy(() =>
  import('@/features/parking-lots/pages/ParkingLotsPage').then((module) => ({
    default: module.ParkingLotsPage,
  })),
);
const PaymentDetailPage = lazy(() =>
  import('@/features/payments/pages/PaymentDetailPage').then((module) => ({
    default: module.PaymentDetailPage,
  })),
);
const PaymentsPage = lazy(() =>
  import('@/features/payments/pages/PaymentsPage').then((module) => ({
    default: module.PaymentsPage,
  })),
);
const ReportsPage = lazy(() =>
  import('@/features/reports/pages/ReportsPage').then((module) => ({
    default: module.ReportsPage,
  })),
);
const ParkingOperationsPage = lazy(() =>
  import('@/features/sessions/pages/ParkingOperationsPage').then((module) => ({
    default: module.ParkingOperationsPage,
  })),
);
const TicketsPage = lazy(() =>
  import('@/features/tickets/pages/TicketsPage').then((module) => ({
    default: module.TicketsPage,
  })),
);
const UserCreatePage = lazy(() =>
  import('@/features/users/pages/UserCreatePage').then((module) => ({
    default: module.UserCreatePage,
  })),
);
const UserDetailPage = lazy(() =>
  import('@/features/users/pages/UserDetailPage').then((module) => ({
    default: module.UserDetailPage,
  })),
);
const UserEditPage = lazy(() =>
  import('@/features/users/pages/UserEditPage').then((module) => ({
    default: module.UserEditPage,
  })),
);
const UsersPage = lazy(() =>
  import('@/features/users/pages/UsersPage').then((module) => ({ default: module.UsersPage })),
);
const WalletPage = lazy(() =>
  import('@/features/wallet/pages/WalletPage').then((module) => ({ default: module.WalletPage })),
);
const VehicleDetailPage = lazy(() =>
  import('@/features/vehicles/pages/VehicleDetailPage').then((module) => ({
    default: module.VehicleDetailPage,
  })),
);
const VehicleFormPage = lazy(() =>
  import('@/features/vehicles/pages/VehicleFormPage').then((module) => ({
    default: module.VehicleFormPage,
  })),
);
const VehiclesPage = lazy(() =>
  import('@/features/vehicles/pages/VehiclesPage').then((module) => ({
    default: module.VehiclesPage,
  })),
);
const DesignSystemPage = lazy(() =>
  import('./pages/DesignSystemPage').then((module) => ({ default: module.DesignSystemPage })),
);

export default function App() {
  return (
    <Suspense fallback={<AuthLoadingScreen label="Loading page" />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AuthenticatedLayout />}>
            <Route path="/" element={<RoleLandingRedirect />} />

            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'ATTENDANT']} />}>
              <Route path="/dashboard" element={<StaffDashboardPage />} />
              <Route path="/reports" element={<ReportsPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['OWNER']} />}>
              <Route path="/my-dashboard" element={<OwnerDashboardPage />} />
              <Route path="/wallet" element={<WalletPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'ATTENDANT', 'OWNER']} />}>
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/payments/:id" element={<PaymentDetailPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'ATTENDANT']} />}>
              <Route path="/vehicles/new" element={<VehicleFormPage mode="create" />} />
              <Route path="/vehicles/:id/edit" element={<VehicleFormPage mode="edit" />} />
              <Route path="/parking-lots" element={<ParkingLotsPage />} />
              <Route path="/parking-lots/:id" element={<ParkingLotDetailPage />} />
              <Route path="/operations" element={<ParkingOperationsPage />} />
              <Route path="/tickets" element={<TicketsPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
              <Route path="/parking-lots/new" element={<ParkingLotFormPage mode="create" />} />
              <Route path="/parking-lots/:id/edit" element={<ParkingLotFormPage mode="edit" />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/users/new" element={<UserCreatePage />} />
              <Route path="/users/:id" element={<UserDetailPage />} />
              <Route path="/users/:id/edit" element={<UserEditPage />} />
            </Route>

            {import.meta.env.DEV && <Route path="/design-system" element={<DesignSystemPage />} />}
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
