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
import { writeAuthToken } from '@/lib/auth/storage';
import { render, screen } from '@testing-library/react';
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
    getOwnerWallet: vi.fn(),
    getActiveSessions: vi.fn(),
    getVehicles: vi.fn(),
    getPayments: vi.fn(),
    getWalletTransactions: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);
const mockedDashboardService = vi.mocked(dashboardService);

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
  return screen.findByRole('heading', { name }, { timeout: 5000 });
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();

  mockedDashboardService.getStaffSummary.mockResolvedValue(staffSummary);
  mockedDashboardService.getRevenueReport.mockResolvedValue(revenueReport);
  mockedDashboardService.getOccupancyReport.mockResolvedValue(occupancyReport);
  mockedDashboardService.getPaymentReport.mockResolvedValue(paymentReport);
  mockedDashboardService.getOwnerWallet.mockResolvedValue(wallet);
  mockedDashboardService.getActiveSessions.mockResolvedValue(listResult([session]));
  mockedDashboardService.getVehicles.mockResolvedValue(listResult([vehicle]));
  mockedDashboardService.getPayments.mockResolvedValue(listResult([payment]));
  mockedDashboardService.getWalletTransactions.mockResolvedValue(listResult([walletTransaction]));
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
});
