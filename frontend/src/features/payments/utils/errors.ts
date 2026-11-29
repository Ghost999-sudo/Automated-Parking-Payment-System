import { apiErrorMessage, isApiError } from '@/lib/api/errors';

const paymentMessages: Record<string, string> = {
  PAYMENT_NOT_FOUND: 'That payment record was not found or is outside your access scope.',
  SESSION_NOT_FOUND: 'The session linked to that payment could not be found.',
  FORBIDDEN: 'Your role is not permitted to view or manage that payment record.',
  BAD_REQUEST: 'A payment filter was invalid. Check the session ID, status and sort selection.',
  VALIDATION_FAILED: 'A payment filter was invalid. Check the values and try again.',
  NOT_FOUND: 'The backend could not resolve that payment attempt.',
  PAYMENT_INITIATION_FAILED: 'The payment provider rejected the attempt. No success was recorded.',
};

export function paymentHistoryMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;

  for (const [code, message] of Object.entries(paymentMessages)) {
    if (isApiError(error, code)) return message;
  }

  return apiErrorMessage(error, fallback);
}
