import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute';
import { RoleLandingRedirect } from '@/features/auth/components/RoleLandingRedirect';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { CheckoutPage } from '@/features/checkout/pages/CheckoutPage';
import { OwnerDashboardPage } from '@/features/dashboard/pages/OwnerDashboardPage';
import { StaffDashboardPage } from '@/features/dashboard/pages/StaffDashboardPage';
import { ParkingLotDetailPage } from '@/features/parking-lots/pages/ParkingLotDetailPage';
import { ParkingLotFormPage } from '@/features/parking-lots/pages/ParkingLotFormPage';
import { ParkingLotsPage } from '@/features/parking-lots/pages/ParkingLotsPage';
import { PaymentDetailPage } from '@/features/payments/pages/PaymentDetailPage';
import { PaymentsPage } from '@/features/payments/pages/PaymentsPage';
import { ReportsPage } from '@/features/reports/pages/ReportsPage';
import { ParkingOperationsPage } from '@/features/sessions/pages/ParkingOperationsPage';
import { TicketsPage } from '@/features/tickets/pages/TicketsPage';
import { UserCreatePage } from '@/features/users/pages/UserCreatePage';
import { UserDetailPage } from '@/features/users/pages/UserDetailPage';
import { UserEditPage } from '@/features/users/pages/UserEditPage';
import { UsersPage } from '@/features/users/pages/UsersPage';
import { WalletPage } from '@/features/wallet/pages/WalletPage';
import { VehicleDetailPage } from '@/features/vehicles/pages/VehicleDetailPage';
import { VehicleFormPage } from '@/features/vehicles/pages/VehicleFormPage';
import { VehiclesPage } from '@/features/vehicles/pages/VehiclesPage';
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
  );
}
