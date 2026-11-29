import { ApiRequestError } from '@/lib/api/client';
import { describe, expect, it } from 'vitest';
import { checkInServerMessage } from './errors';

function apiError(errorCode: string) {
  return new ApiRequestError('Backend rejected the check-in.', {
    status: 409,
    errorCode,
  });
}

describe('check-in server messages', () => {
  it.each([
    'ACTIVE_SESSION_EXISTS',
    'PARKING_LOT_FULL',
    'PARKING_LOT_INACTIVE',
    'NO_PRICING_RULE',
    'VEHICLE_NOT_FOUND',
    'PARKING_LOT_NOT_FOUND',
  ])('maps %s to a clear backend validation message', (errorCode) => {
    const message = checkInServerMessage(apiError(errorCode), 'Fallback message');

    expect(message).not.toBe('Backend rejected the check-in.');
    expect(message).not.toBe('Fallback message');
    expect(message.length).toBeGreaterThan(20);
  });

  it('falls back to the backend message for unmapped errors', () => {
    expect(checkInServerMessage(apiError('SOMETHING_ELSE'), 'Fallback message')).toBe(
      'Backend rejected the check-in.',
    );
  });

  it('uses the fallback when there is no error', () => {
    expect(checkInServerMessage(null, 'Fallback message')).toBe('Fallback message');
  });
});
