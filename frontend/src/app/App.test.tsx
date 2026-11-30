import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { authService } from '@/features/auth/services/authService';
import type { AuthUser } from '@/features/auth/types';
import type {
  DashboardSummaryResponse,
  OccupancyReportResponse,
  ParkingSessionResponse,
  PaymentReportResponse,
  PaymentResponse,
  RevenueReportResponse,
  VehicleResponse,
  WalletResponse,
  WalletTransactionResponse,
} from '@/features/dashboard/types';
import { dashboardService } from '@/features/dashboard/services/dashboardService';
import { parkingLotService } from '@/features/parking-lots/services/parkingLotService';
import { paymentService } from '@/features/payments/services/paymentService';
import { sessionService } from '@/features/sessions/services/sessionService';
import { userService } from '@/features/users/services/userService';
import { vehicleService } from '@/features/vehicles/services/vehicleService';
import { walletService } from '@/features/wallet/services/walletService';
import { writeAuthToken } from '@/lib/auth/storage';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';

vi.mock('@/features/auth/services/authService', () => ({
  authService: {
    login: vi.fn(),
    getCurrentUser: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('@/features/dashboard/services/dashboardService', () => ({
  dashboardService: {
    getStaffSummary: vi.fn(),
    getRevenueReport: vi.fn(),
    getOccupancyReport: vi.fn(),
    getPaymentReport: vi.fn(),
    getSessionReport: vi.fn(),
    getOwnerWallet: vi.fn(),
    getActiveSessions: vi.fn(),
    getVehicles: vi.fn(),
    getPayments: vi.fn(),
    getWalletTransactions: vi.fn(),
  },
}));

vi.mock('@/features/dashboard/pages/StaffDashboardPage', async () => {
  const { useAuth } = await import('@/features/auth/authContext');

  return {
    StaffDashboardPage: () => {
      const { user } = useAuth();
      return <h1>{user?.role === 'ATTENDANT' ? 'Attendant dashboard' : 'Parking overview'}</h1>;
    },
  };
});

vi.mock('@/features/vehicles/services/vehicleService', () => ({
  vehicleService: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    getHistory: vi.fn(),
    getOwners: vi.fn(),
  },
}));

vi.mock('@/features/parking-lots/services/parkingLotService', () => ({
  parkingLotService: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    getOccupancy: vi.fn(),
    getSessionReport: vi.fn(),
  },
}));

vi.mock('@/features/sessions/services/sessionService', () => ({
  sessionService: {
    listActive: vi.fn(),
    getById: vi.fn(),
    checkIn: vi.fn(),
  },
}));

vi.mock('@/features/tickets/services/ticketService', () => ({
  ticketService: {
    generate: vi.fn(),
    validate: vi.fn(),
  },
}));

vi.mock('@/features/checkout/services/checkoutService', () => ({
  checkoutService: {
    getSession: vi.fn(),
    estimate: vi.fn(),
    quote: vi.fn(),
    complete: vi.fn(),
    getOutstanding: vi.fn(),
  },
}));

vi.mock('@/features/payments/services/paymentService', () => ({
  PAYMENT_HISTORY_SORT: 'createdAt,DESC',
  PAYMENT_PAGE_SIZE: 10,
  paymentService: {
    initiateMpesa: vi.fn(),
    payWithWallet: vi.fn(),
    recordCash: vi.fn(),
    getById: vi.fn(),
    list: vi.fn(),
    listBySession: vi.fn(),
  },
}));

vi.mock('@/features/wallet/services/walletService', () => ({
  walletService: {
    getWallet: vi.fn(),
    getTransactions: vi.fn(),
    deposit: vi.fn(),
  },
}));

vi.mock('@/features/users/services/userService', () => ({
  USER_PAGE_SIZE: 10,
  USER_SORT: 'userId,ASC',
  userService: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    changeStatus: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);
const mockedDashboardService = vi.mocked(dashboardService);
const mockedVehicleService = vi.mocked(vehicleService);
const mockedParkingLotService = vi.mocked(parkingLotService);
const mockedSessionService = vi.mocked(sessionService);
const mockedPaymentService = vi.mocked(paymentService);
const mockedWalletService = vi.mocked(walletService);
const mockedUserService = vi.mocked(userService);

function makeUser(role: AuthUser['role']): AuthUser {
  return {
    userId: 1,
    fullName: `${role} User`,
    email: `${role.toLowerCase()}@test.local`,
    phone: null,
    role,
    status: 'ACTIVE',
    createdAt: '2026-11-29T00:00:00Z',
    updatedAt: '2026-11-29T00:00:00Z',
  };
}

const adminUser = makeUser('ADMIN');
const ownerUser = makeUser('OWNER');

const payment: PaymentResponse = {
  paymentId: 1,
  sessionId: 1,
  initiatedBy: 2,
  amount: 250,
  currency: 'KES',
  paymentMethod: 'MPESA',
  paymentStatus: 'SUCCESS',
  providerReference: 'provider-1',
  receiptNumber: 'RCP-1',
  paidAt: '2026-11-29T08:00:00+03:00',
  createdAt: '2026-11-29T08:00:00+03:00',
  updatedAt: '2026-11-29T08:00:00+03:00',
};

const session: ParkingSessionResponse = {
  sessionId: 1,
  vehicleId: 1,
  plateNumber: 'KAA123A',
  lotId: 1,
  lotName: 'Main Lot',
  attendantId: 2,
  pricingRuleId: 1,
  hourlyRateSnapshot: 100,
  gracePeriodSnapshot: 15,
  billingIncrementSnapshot: 60,
  calculatedFee: 250,
  currency: 'KES',
  status: 'ACTIVE',
  entryTime: '2026-11-29T07:00:00+03:00',
  exitTime: null,
  createdAt: '2026-11-29T07:00:00+03:00',
  updatedAt: null,
};

const staffSummary: DashboardSummaryResponse = {
  totalVehicles: 4,
  totalCapacity: 20,
  occupiedSpaces: 3,
  availableSpaces: 17,
  activeSessions: 3,
  completedSessions: 8,
  dailyRevenue: 750,
  weeklyRevenue: 2500,
  monthlyRevenue: 9000,
  revenueByPaymentMethod: { MPESA: 6000, WALLET: 3000 },
  recentTransactions: [payment],
  recentActivity: [session],
  generatedAt: '2026-11-29T08:00:00Z',
};

const revenueReport: RevenueReportResponse = {
  from: '2026-11-01T00:00:00+03:00',
  to: '2026-11-29T23:59:59+03:00',
  groupBy: 'DAY',
  totalRevenue: 9000,
  successfulPayments: 12,
  revenueByPaymentMethod: { MPESA: 6000, WALLET: 3000 },
  buckets: [{ period: '2026-11-29', amount: 750, paymentCount: 3 }],
};

const occupancyReport: OccupancyReportResponse = {
  totalCapacity: 20,
  occupiedNow: 3,
  availableNow: 17,
  lots: [
    {
      lotId: 1,
      lotName: 'Main Lot',
      status: 'ACTIVE',
      totalCapacity: 20,
      occupiedNow: 3,
      availableNow: 17,
      sessionsInPeriod: 3,
      completedInPeriod: 8,
    },
  ],
};

const paymentReport: PaymentReportResponse = {
  totalAttempts: 12,
  successfulAmount: 9000,
  payments: [payment],
  outstanding: [],
};

const wallet: WalletResponse = {
  walletId: 1,
  ownerId: 3,
  balance: 1500,
  status: 'ACTIVE',
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-29T08:00:00Z',
};

const vehicle: VehicleResponse = {
  vehicleId: 1,
  ownerId: 3,
  plateNumber: 'KAA123A',
  vehicleType: 'SEDAN',
  make: 'Toyota',
  model: 'Corolla',
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: null,
};

const walletTransaction: WalletTransactionResponse = {
  walletTransactionId: 1,
  walletId: 1,
  paymentId: null,
  amount: 2000,
  transactionType: 'DEPOSIT',
  referenceCode: 'deposit-1',
  balanceAfter: 2000,
  createdAt: '2026-11-02T09:00:00Z',
};

const parkingLot = {
  lotId: 1,
  lotName: 'Main Lot',
  location: 'Westlands',
  totalCapacity: 20,
  status: 'ACTIVE' as const,
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: null,
};

const occupancy = {
  lotId: 1,
  lotName: 'Main Lot',
  status: 'ACTIVE' as const,
  totalCapacity: 20,
  occupiedSpaces: 3,
  availableSpaces: 17,
};

const ownerOption = {
  userId: 3,
  fullName: 'Owner User',
  email: 'owner@test.local',
  role: 'OWNER' as const,
  status: 'ACTIVE' as const,
};

const managedUser = {
  userId: 7,
  fullName: 'Managed User',
  email: 'managed@example.com',
  phone: null,
  role: 'ATTENDANT' as const,
  status: 'ACTIVE' as const,
  createdAt: '2026-11-29T08:00:00Z',
  updatedAt: '2026-11-29T08:00:00Z',
};

function listResult<T>(items: T[]) {
  return { items, total: items.length, page: 0, pageSize: 10 };
}

function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

function findHeading(name: RegExp) {
  return screen.findByRole('heading', { name }, { timeout: 15000 });
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();

  mockedDashboardService.getStaffSummary.mockResolvedValue(staffSummary);
  mockedDashboardService.getRevenueReport.mockResolvedValue(revenueReport);
  mockedDashboardService.getOccupancyReport.mockResolvedValue(occupancyReport);
  mockedDashboardService.getPaymentReport.mockResolvedValue(paymentReport);
  mockedDashboardService.getSessionReport.mockResolvedValue({
    totalSessions: 1,
    sessions: [session],
  });
  mockedDashboardService.getOwnerWallet.mockResolvedValue(wallet);
  mockedDashboardService.getActiveSessions.mockResolvedValue(listResult([session]));
  mockedDashboardService.getVehicles.mockResolvedValue(listResult([vehicle]));
  mockedDashboardService.getPayments.mockResolvedValue(listResult([payment]));
  mockedDashboardService.getWalletTransactions.mockResolvedValue(listResult([walletTransaction]));
  mockedVehicleService.list.mockResolvedValue(listResult([vehicle]));
  mockedVehicleService.getById.mockResolvedValue(vehicle);
  mockedVehicleService.getHistory.mockResolvedValue(listResult([session]));
  mockedVehicleService.getOwners.mockResolvedValue(listResult([ownerOption]));
  mockedParkingLotService.list.mockResolvedValue(listResult([parkingLot]));
  mockedParkingLotService.getById.mockResolvedValue(parkingLot);
  mockedParkingLotService.getOccupancy.mockResolvedValue(occupancy);
  mockedParkingLotService.getSessionReport.mockResolvedValue({
    totalSessions: 1,
    sessions: [session],
  });
  mockedSessionService.listActive.mockResolvedValue(listResult([session]));
  mockedSessionService.getById.mockResolvedValue(session);
  mockedPaymentService.list.mockResolvedValue(listResult([payment]));
  mockedPaymentService.getById.mockResolvedValue(payment);
  mockedWalletService.getWallet.mockResolvedValue(wallet);
  mockedWalletService.getTransactions.mockResolvedValue(listResult([walletTransaction]));
  mockedUserService.list.mockResolvedValue(listResult([managedUser]));
  mockedUserService.getById.mockResolvedValue(managedUser);
});

describe('App', () => {
  it('redirects unauthenticated users from the root route to login', async () => {
    renderAt('/');

    expect(await findHeading(/welcome back/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /parking overview/i })).not.toBeInTheDocument();
  });

  it('redirects an authenticated admin from the root route to the staff dashboard', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/');

    expect(await findHeading(/parking overview/i)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });

  it('redirects an authenticated owner from the root route to the owner dashboard', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
  });

  it('redirects an owner away from the staff dashboard', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/dashboard');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /parking overview/i })).not.toBeInTheDocument();
  });

  it('redirects an authenticated user away from the login page', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/login');

    expect(await findHeading(/parking overview/i)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /welcome back/i })).not.toBeInTheDocument();
  });

  it('renders the not-found page for an unknown route', () => {
    renderAt('/does-not-exist');

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return home/i })).toHaveAttribute('href', '/');
  });

  it('shows vehicles to an owner without staff management actions', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/vehicles');

    expect(await findHeading(/^vehicles$/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /register vehicle/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^edit$/i })).not.toBeInTheDocument();
  });

  it('allows an admin to open the vehicle registration form', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/vehicles/new');

    expect(await findHeading(/register vehicle/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/registration number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/owner id/i)).toBeInTheDocument();
  });

  it('redirects an owner away from parking lot management', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/parking-lots');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
  });

  it('allows an admin to open the facility creation form', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/parking-lots/new');

    expect(await findHeading(/create parking facility/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/facility name/i)).toBeInTheDocument();
  });

  it('redirects an attendant away from facility creation', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/parking-lots/new');

    expect(await findHeading(/attendant dashboard/i)).toBeInTheDocument();
  });

  it('shows parking facilities with backend occupancy to an admin', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/parking-lots');

    expect(await findHeading(/parking lots/i)).toBeInTheDocument();
    expect(await screen.findByText('Main Lot')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create facility/i })).toBeInTheDocument();
    expect(mockedParkingLotService.getOccupancy).toHaveBeenCalledWith(1);
  });

  it('redirects an owner away from parking operations', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/operations');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /check in vehicle/i })).not.toBeInTheDocument();
  });

  it('allows an attendant to open parking operations', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/operations');

    expect(await findHeading(/^parking operations$/i)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: /check in vehicle/i })).toBeInTheDocument();
    expect(mockedSessionService.listActive).toHaveBeenCalled();
  });

  it('redirects an owner away from ticket handling', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/tickets');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
  });

  it('allows an attendant to open the tickets page', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/tickets');

    expect(await findHeading(/^tickets$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /validate ticket/i })).toBeInTheDocument();
  });

  it('redirects an owner away from checkout', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/checkout');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /complete session/i })).not.toBeInTheDocument();
  });

  it('allows an attendant to open checkout', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/checkout');

    expect(await findHeading(/^checkout$/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /find ticket/i })).toBeInTheDocument();
  });

  it('shows an owner their scoped payment history without staff report filters', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/payments');

    expect(await findHeading(/^payments$/i)).toBeInTheDocument();
    expect(await screen.findByText('RCP-1')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: /staff payment report filters/i }),
    ).not.toBeInTheDocument();
  });

  it('allows an attendant to view payment details', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/payments/1');

    expect(await findHeading(/payment RCP-1/i)).toBeInTheDocument();
    expect(mockedPaymentService.getById).toHaveBeenCalledWith(1);
  });

  it('shows staff payment report filters to an attendant', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/payments');

    expect(
      await screen.findByRole('heading', { name: /staff payment report filters/i }),
    ).toBeInTheDocument();
    expect(mockedDashboardService.getPaymentReport).toHaveBeenCalled();
  });

  it('allows an owner to open the wallet and redirects staff away', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/wallet');

    expect(await findHeading(/^my wallet$/i)).toBeInTheDocument();
    expect(await screen.findByText(/wallet #1/i)).toBeInTheDocument();
    expect(mockedWalletService.getWallet).toHaveBeenCalled();
  });

  it('redirects an admin away from the owner wallet', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/wallet');

    expect(await findHeading(/parking overview/i)).toBeInTheDocument();
    expect(mockedWalletService.getWallet).not.toHaveBeenCalled();
  });

  it('allows an admin to open user management', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);

    renderAt('/users');

    expect(await findHeading(/^users$/i)).toBeInTheDocument();
    expect(await screen.findByText('Managed User')).toBeInTheDocument();
    expect(mockedUserService.list).toHaveBeenCalled();
  });

  it('requires confirmation before changing a user status', async () => {
    const user = userEvent.setup();
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(adminUser);
    mockedUserService.changeStatus.mockResolvedValue(managedUser);

    renderAt('/users/7');

    expect(await findHeading(/managed user/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /deactivate user/i }));

    const dialog = await screen.findByRole('dialog', { name: /deactivate this user/i });
    expect(mockedUserService.changeStatus).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: /deactivate user/i }));

    await waitFor(() => {
      expect(mockedUserService.changeStatus).toHaveBeenCalledWith(7, { status: 'INACTIVE' });
    });
  });

  it('redirects an attendant away from user management', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/users');

    expect(await findHeading(/attendant dashboard/i)).toBeInTheDocument();
  });

  it('allows staff to open reports', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(makeUser('ATTENDANT'));

    renderAt('/reports');

    expect(await findHeading(/^reports$/i)).toBeInTheDocument();
    expect(mockedDashboardService.getRevenueReport).toHaveBeenCalled();
  });

  it('redirects an owner away from reports', async () => {
    writeAuthToken('jwt-token');
    mockedAuthService.getCurrentUser.mockResolvedValue(ownerUser);

    renderAt('/reports');

    expect(await findHeading(/my dashboard/i)).toBeInTheDocument();
  });
}, 15000);
