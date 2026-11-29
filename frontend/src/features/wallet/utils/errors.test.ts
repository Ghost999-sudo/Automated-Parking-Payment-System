import { ApiRequestError } from '@/lib/api/client';
import { describe, expect, it } from 'vitest';
import { walletServerMessage } from './errors';

function apiError(errorCode: string) {
  return new ApiRequestError('Backend rejected this request.', { status: 409, errorCode });
}

describe('wallet server messages', () => {
  it.each([
    'WALLET_INACTIVE',
    'INSUFFICIENT_WALLET_BALANCE',
    'WALLET_NOT_FOUND',
    'PAYMENT_INITIATION_FAILED',
    'INVALID_SESSION_STATUS',
    'PAYMENT_AMOUNT_EXCEEDS_DUE',
    'FORBIDDEN',
    'BAD_REQUEST',
    'VALIDATION_FAILED',
  ])('maps %s to operator guidance', (errorCode) => {
    const message = walletServerMessage(apiError(errorCode), 'Fallback');

    expect(message).not.toBe('Backend rejected this request.');
    expect(message).not.toBe('Fallback');
  });

  it('uses the backend message for unmapped codes', () => {
    expect(walletServerMessage(apiError('UNKNOWN'), 'Fallback')).toBe(
      'Backend rejected this request.',
    );
  });
});
