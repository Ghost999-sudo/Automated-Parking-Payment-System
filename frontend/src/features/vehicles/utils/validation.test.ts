import { describe, expect, it } from 'vitest';
import { toVehicleFormValues, toVehicleMutationValues, validateVehicleForm } from './validation';

describe('vehicle form validation', () => {
  it('requires a registration number and vehicle type', () => {
    expect(
      validateVehicleForm({
        plateNumber: '   ',
        vehicleType: '',
        make: '',
        model: '',
        ownerId: '',
      }),
    ).toMatchObject({ plateNumber: expect.any(String), vehicleType: expect.any(String) });
  });

  it('rejects invalid owner IDs but allows unassigned vehicles', () => {
    const invalid = validateVehicleForm({
      plateNumber: 'KAA123A',
      vehicleType: 'SEDAN',
      make: '',
      model: '',
      ownerId: 'abc',
    });

    expect(invalid.ownerId).toMatch(/valid owner ID/i);
    expect(
      validateVehicleForm({
        plateNumber: 'KAA123A',
        vehicleType: 'SEDAN',
        make: '',
        model: '',
        ownerId: '',
      }).ownerId,
    ).toBeUndefined();
  });

  it('converts form values to the exact backend mutation shape', () => {
    expect(
      toVehicleMutationValues({
        plateNumber: ' KAA123A ',
        vehicleType: 'SUV',
        make: ' Toyota ',
        model: '',
        ownerId: '12',
      }),
    ).toEqual({
      plateNumber: 'KAA123A',
      vehicleType: 'SUV',
      make: 'Toyota',
      model: null,
      ownerId: 12,
    });
  });

  it('maps a backend vehicle response back to editable form values', () => {
    expect(
      toVehicleFormValues({
        vehicleId: 1,
        ownerId: null,
        plateNumber: 'KAA123A',
        vehicleType: 'SEDAN',
        make: null,
        model: 'Corolla',
        createdAt: '2026-11-29T00:00:00Z',
        updatedAt: null,
      }),
    ).toEqual({
      plateNumber: 'KAA123A',
      vehicleType: 'SEDAN',
      make: '',
      model: 'Corolla',
      ownerId: '',
    });
  });
});
