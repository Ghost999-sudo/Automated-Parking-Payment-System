import { ApiRequestError } from '@/lib/api/client';
import { describe, expect, it } from 'vitest';
import { userServerMessage } from './errors';

describe('user server messages', () => {
  it.each([
    'EMAIL_ALREADY_EXISTS',
    'USER_NOT_FOUND',
    'FORBIDDEN',
    'BAD_REQUEST',
    'VALIDATION_FAILED',
  ])('maps %s to operator guidance', (errorCode) => {
    const error = new ApiRequestError('Backend rejected this request.', {
      status: 409,
      errorCode,
    });
    expect(userServerMessage(error, 'Fallback')).not.toBe('Fallback');
  });

  it('falls back to backend message for unmapped codes', () => {
    const error = new ApiRequestError('Backend rejected this request.', {
      status: 409,
      errorCode: 'UNKNOWN',
    });
    expect(userServerMessage(error, 'Fallback')).toBe('Backend rejected this request.');
  });
});
