import { ApiRequestError } from '@/lib/api/client';
import { describe, expect, it } from 'vitest';
import { paymentHistoryMessage } from './errors';

describe('payment history messages', () => {
  it.each([
    'PAYMENT_NOT_FOUND',
    'SESSION_NOT_FOUND',
    'FORBIDDEN',
    'BAD_REQUEST',
    'VALIDATION_FAILED',
    'NOT_FOUND',
    'PAYMENT_INITIATION_FAILED',
  ])('maps %s to operator guidance', (errorCode) => {
    const error = new ApiRequestError('Backend rejected this request.', {
      status: 404,
      errorCode,
    });

    expect(paymentHistoryMessage(error, 'Fallback')).not.toBe('Fallback');
  });

  it('falls back to the backend message for an unmapped code', () => {
    const error = new ApiRequestError('Backend rejected this request.', {
      status: 409,
      errorCode: 'UNKNOWN',
    });

    expect(paymentHistoryMessage(error, 'Fallback')).toBe('Backend rejected this request.');
  });
});
