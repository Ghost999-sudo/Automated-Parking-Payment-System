import { ApiRequestError } from '@/lib/api/client';
import { describe, expect, it } from 'vitest';
import { checkoutServerMessage } from './errors';

function apiError(errorCode: string) {
  return new ApiRequestError('Backend rejected this request.', { status: 409, errorCode });
}

describe('checkout server messages', () => {
  it.each([
    'INVALID_TICKET',
    'SESSION_NOT_FOUND',
    'INVALID_SESSION_STATUS',
    'PAYMENT_REQUIRED',
    'PAYMENT_AMOUNT_EXCEEDS_DUE',
    'PAYMENT_IDEMPOTENCY_CONFLICT',
    'INSUFFICIENT_WALLET_BALANCE',
    'WALLET_INACTIVE',
    'PAYMENT_INITIATION_FAILED',
    'FORBIDDEN',
  ])('maps %s to operator guidance', (errorCode) => {
    const message = checkoutServerMessage(apiError(errorCode), 'Fallback');

    expect(message).not.toBe('Backend rejected this request.');
    expect(message).not.toBe('Fallback');
  });

  it('uses the backend message for unmapped codes', () => {
    expect(checkoutServerMessage(apiError('UNKNOWN'), 'Fallback')).toBe(
      'Backend rejected this request.',
    );
  });
});
