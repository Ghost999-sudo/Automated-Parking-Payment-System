import { apiErrorMessage, isApiError } from '@/lib/api/errors';

const checkoutMessages: Record<string, string> = {
  INVALID_TICKET: 'That QR ticket is invalid or its session is no longer open.',
  SESSION_NOT_FOUND: 'The parking session could not be found or is outside your access scope.',
  INVALID_SESSION_STATUS:
    'The session is not in a valid state for this checkout step. Refresh the session before retrying.',
  PAYMENT_REQUIRED:
    'A successful payment covering the quoted fee is required before the session can be completed.',
  PAYMENT_AMOUNT_EXCEEDS_DUE:
    'The payment amount exceeds the outstanding balance, or the session is already fully paid.',
  PAYMENT_IDEMPOTENCY_CONFLICT:
    'That retry key was used for a different payment. Start a new payment attempt.',
  INSUFFICIENT_WALLET_BALANCE: 'The owner wallet has insufficient balance for this payment.',
  WALLET_INACTIVE: 'The owner wallet is inactive, so wallet payment is unavailable.',
  PAYMENT_INITIATION_FAILED:
    'The payment provider rejected the initiation. Review the payment record and retry with a new attempt.',
  FORBIDDEN: 'Your role is not permitted to perform this payment or checkout action.',
};

export function checkoutServerMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;

  for (const [code, message] of Object.entries(checkoutMessages)) {
    if (isApiError(error, code)) return message;
  }

  return apiErrorMessage(error, fallback);
}
