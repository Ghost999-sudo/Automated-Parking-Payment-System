import type {
  OutstandingPaymentResponse,
  ParkingSessionResponse,
  ParkingSessionStatus,
} from '@/features/dashboard/types';

export interface CheckoutQuoteResponse {
  sessionId: number;
  quotedAt: string;
  entryTime: string;
  totalMinutes: number;
  gracePeriodMinutes: number;
  billableMinutes: number;
  billingIncrementMinutes: number;
  billableUnits: number;
  hourlyRate: number;
  quotedFee: number;
  currency: string;
  sessionStatus: ParkingSessionStatus;
}

export type CheckoutSession = ParkingSessionResponse;

export interface TicketLookupResult {
  sessionId: number;
  sessionStatus: ParkingSessionStatus;
  plateNumber: string;
  lotName: string;
  entryTime: string;
}

export type CheckoutStep = 'lookup' | 'session' | 'quote' | 'payment' | 'complete';

export type { OutstandingPaymentResponse };
