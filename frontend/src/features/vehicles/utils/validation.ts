import type { VehicleFormValues, VehicleMutationValues, VehicleResponse } from '../types';

export type VehicleFieldErrors = Partial<Record<keyof VehicleFormValues, string>>;

export function validateVehicleForm(values: VehicleFormValues): VehicleFieldErrors {
  const errors: VehicleFieldErrors = {};

  if (!values.plateNumber.trim()) {
    errors.plateNumber = 'Registration number is required.';
  } else if (values.plateNumber.trim().length > 20) {
    errors.plateNumber = 'Use 20 characters or fewer.';
  }

  if (!values.vehicleType) {
    errors.vehicleType = 'Select a vehicle type.';
  }

  if (values.make.trim().length > 100) {
    errors.make = 'Use 100 characters or fewer.';
  }

  if (values.model.trim().length > 100) {
    errors.model = 'Use 100 characters or fewer.';
  }

  if (values.ownerId.trim()) {
    const ownerId = Number(values.ownerId);
    if (!Number.isInteger(ownerId) || ownerId <= 0) {
      errors.ownerId = 'Enter a valid owner ID, or leave this unassigned.';
    }
  }

  return errors;
}

export function toVehicleMutationValues(values: VehicleFormValues): VehicleMutationValues {
  return {
    plateNumber: values.plateNumber.trim(),
    vehicleType: values.vehicleType as VehicleMutationValues['vehicleType'],
    make: values.make.trim() || null,
    model: values.model.trim() || null,
    ownerId: values.ownerId.trim() ? Number(values.ownerId) : null,
  };
}

export function toVehicleFormValues(vehicle: VehicleResponse): VehicleFormValues {
  return {
    plateNumber: vehicle.plateNumber,
    vehicleType: vehicle.vehicleType,
    make: vehicle.make ?? '',
    model: vehicle.model ?? '',
    ownerId: vehicle.ownerId === null ? '' : String(vehicle.ownerId),
  };
}
