import type { PaymentMethod, PaymentStatus } from '@/features/dashboard/types';

export interface InitiatePaymentRequest {
  sessionId: number;
  amount?: number;
  phoneNumber?: string;
}

export interface RecordCashPaymentRequest {
  sessionId: number;
  amount?: number;
}

export const PAYMENT_STATUSES: readonly PaymentStatus[] = [
  'INITIATED',
  'PENDING',
  'SUCCESS',
  'FAILED',
  'REVERSED',
];

export const PAYMENT_METHODS: readonly PaymentMethod[] = ['MPESA', 'WALLET', 'CASH'];
