import { describe, expect, it } from 'vitest';
import { validateCheckInSelection } from './validation';

describe('check-in validation', () => {
  it('requires both a vehicle and an active facility', () => {
    expect(validateCheckInSelection({ vehicleId: null, lotId: null })).toEqual({
      vehicleId: expect.any(String),
      lotId: expect.any(String),
    });
  });

  it('accepts valid backend identifiers', () => {
    expect(validateCheckInSelection({ vehicleId: 4, lotId: 2 })).toEqual({});
  });
});
