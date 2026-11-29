import type { PaymentStatus } from '@/features/dashboard/types';

const terminalStatuses: readonly PaymentStatus[] = ['SUCCESS', 'FAILED', 'REVERSED'];

export function isTerminalPaymentStatus(status: PaymentStatus): boolean {
  return terminalStatuses.includes(status);
}

export function isPaymentConfirmed(status: PaymentStatus): boolean {
  return status === 'SUCCESS';
}

export function paymentStatusMessage(status: PaymentStatus): string {
  switch (status) {
    case 'INITIATED':
      return 'Payment initiated. Waiting for the backend to report confirmation.';
    case 'PENDING':
      return 'Payment pending. Do not treat this payment as successful yet.';
    case 'SUCCESS':
      return 'Payment confirmed by the backend.';
    case 'FAILED':
      return 'Payment failed. Review the backend message before retrying.';
    case 'REVERSED':
      return 'Payment was reversed by the backend.';
  }
}

export function createIdempotencyKey(sessionId: number): string {
  const random =
    globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  return `checkout-${sessionId}-${random}`.replace(/[^A-Za-z0-9._-]/g, '-').slice(0, 96);
}
