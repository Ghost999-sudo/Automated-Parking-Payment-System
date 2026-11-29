import { describe, expect, it } from 'vitest';
import {
  toParkingLotFormValues,
  toParkingLotMutationValues,
  validateParkingLotForm,
} from './validation';

describe('parking lot form validation', () => {
  it('requires name, location, capacity and status', () => {
    expect(
      validateParkingLotForm({
        lotName: '',
        location: '',
        totalCapacity: '',
        status: '',
      }),
    ).toMatchObject({
      lotName: expect.any(String),
      location: expect.any(String),
      totalCapacity: expect.any(String),
      status: expect.any(String),
    });
  });

  it('rejects capacity below one and non-integer values', () => {
    const values = {
      lotName: 'Main Lot',
      location: 'Westlands',
      status: 'ACTIVE' as const,
    };

    expect(validateParkingLotForm({ ...values, totalCapacity: '0' }).totalCapacity).toMatch(
      /at least 1/i,
    );
    expect(validateParkingLotForm({ ...values, totalCapacity: '1.5' }).totalCapacity).toMatch(
      /whole number/i,
    );
  });

  it('converts form values to the exact backend mutation shape', () => {
    expect(
      toParkingLotMutationValues({
        lotName: ' Main Lot ',
        location: ' Westlands ',
        totalCapacity: '40',
        status: 'INACTIVE',
      }),
    ).toEqual({
      lotName: 'Main Lot',
      location: 'Westlands',
      totalCapacity: 40,
      status: 'INACTIVE',
    });
  });

  it('maps a backend facility response back to editable form values', () => {
    expect(
      toParkingLotFormValues({
        lotId: 3,
        lotName: 'Main Lot',
        location: 'Westlands',
        totalCapacity: 40,
        status: 'ACTIVE',
        createdAt: '2026-11-29T00:00:00Z',
        updatedAt: null,
      }),
    ).toEqual({
      lotName: 'Main Lot',
      location: 'Westlands',
      totalCapacity: '40',
      status: 'ACTIVE',
    });
  });
});
