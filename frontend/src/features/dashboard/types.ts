export type ParkingSessionStatus = 'ACTIVE' | 'AWAITING_PAYMENT' | 'COMPLETED' | 'CANCELLED';
export type PaymentStatus = 'INITIATED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'REVERSED';
export type PaymentMethod = 'MPESA' | 'WALLET' | 'CASH';
export type VehicleType = 'MOTORCYCLE' | 'SEDAN' | 'SUV' | 'PICKUP' | 'VAN' | 'BUS' | 'OTHER';
export type ParkingLotStatus = 'ACTIVE' | 'INACTIVE';
export type WalletStatus = 'ACTIVE' | 'INACTIVE';
export type WalletTransactionType = 'DEPOSIT' | 'PARKING_DEDUCTION' | 'REFUND';
export type RevenueGroupBy = 'DAY' | 'WEEK' | 'MONTH';

export interface PaymentResponse {
  paymentId: number;
  sessionId: number;
  initiatedBy: number;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  providerReference: string | null;
  receiptNumber: string;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface ParkingSessionResponse {
  sessionId: number;
  vehicleId: number;
  plateNumber: string;
  lotId: number;
  lotName: string;
  attendantId: number | null;
  pricingRuleId: number | null;
  hourlyRateSnapshot: number;
  gracePeriodSnapshot: number;
  billingIncrementSnapshot: number;
  calculatedFee: number;
  currency: string;
  status: ParkingSessionStatus;
  entryTime: string;
  exitTime: string | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface VehicleResponse {
  vehicleId: number;
  ownerId: number | null;
  plateNumber: string;
  vehicleType: VehicleType;
  make: string | null;
  model: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface WalletResponse {
  walletId: number;
  ownerId: number;
  balance: number;
  status: WalletStatus;
  createdAt: string;
  updatedAt: string | null;
}

export interface WalletTransactionResponse {
  walletTransactionId: number;
  walletId: number;
  paymentId: number | null;
  amount: number;
  transactionType: WalletTransactionType;
  referenceCode: string;
  balanceAfter: number;
  createdAt: string;
}

export interface DashboardSummaryResponse {
  totalVehicles: number;
  totalCapacity: number;
  occupiedSpaces: number;
  availableSpaces: number;
  activeSessions: number;
  completedSessions: number;
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  revenueByPaymentMethod: Partial<Record<PaymentMethod, number>>;
  recentTransactions: PaymentResponse[];
  recentActivity: ParkingSessionResponse[];
  generatedAt: string;
}

export interface RevenueBucket {
  period: string;
  amount: number;
  paymentCount: number;
}

export interface RevenueReportResponse {
  from: string | null;
  to: string | null;
  groupBy: RevenueGroupBy;
  totalRevenue: number;
  successfulPayments: number;
  revenueByPaymentMethod: Partial<Record<PaymentMethod, number>>;
  buckets: RevenueBucket[];
}

export interface OccupancyLotResponse {
  lotId: number;
  lotName: string;
  status: ParkingLotStatus;
  totalCapacity: number;
  occupiedNow: number;
  availableNow: number;
  sessionsInPeriod: number;
  completedInPeriod: number;
}

export interface OccupancyReportResponse {
  totalCapacity: number;
  occupiedNow: number;
  availableNow: number;
  lots: OccupancyLotResponse[];
}

export interface OutstandingPaymentResponse {
  sessionId: number;
  plateNumber: string;
  lotId: number;
  lotName: string;
  quotedFee: number;
  paidAmount: number;
  outstandingAmount: number;
  entryTime: string;
}

export interface PaymentReportResponse {
  totalAttempts: number;
  successfulAmount: number;
  payments: PaymentResponse[];
  outstanding: OutstandingPaymentResponse[];
}

export interface SessionReportResponse {
  totalSessions: number;
  sessions: ParkingSessionResponse[];
}
