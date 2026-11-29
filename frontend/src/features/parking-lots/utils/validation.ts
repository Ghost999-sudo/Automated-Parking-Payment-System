import type { ParkingLotFormValues, ParkingLotMutationValues, ParkingLotResponse } from '../types';

export type ParkingLotFieldErrors = Partial<Record<keyof ParkingLotFormValues, string>>;

export function validateParkingLotForm(values: ParkingLotFormValues): ParkingLotFieldErrors {
  const errors: ParkingLotFieldErrors = {};

  if (!values.lotName.trim()) {
    errors.lotName = 'Facility name is required.';
  } else if (values.lotName.trim().length > 150) {
    errors.lotName = 'Use 150 characters or fewer.';
  }

  if (!values.location.trim()) {
    errors.location = 'Location is required.';
  } else if (values.location.trim().length > 255) {
    errors.location = 'Use 255 characters or fewer.';
  }

  const capacity = Number(values.totalCapacity);
  if (!values.totalCapacity.trim()) {
    errors.totalCapacity = 'Capacity is required.';
  } else if (!Number.isInteger(capacity) || capacity < 1) {
    errors.totalCapacity = 'Capacity must be a whole number of at least 1.';
  }

  if (!values.status) {
    errors.status = 'Select a facility status.';
  }

  return errors;
}

export function toParkingLotMutationValues(values: ParkingLotFormValues): ParkingLotMutationValues {
  return {
    lotName: values.lotName.trim(),
    location: values.location.trim(),
    totalCapacity: Number(values.totalCapacity),
    status: values.status as ParkingLotMutationValues['status'],
  };
}

export function toParkingLotFormValues(lot: ParkingLotResponse): ParkingLotFormValues {
  return {
    lotName: lot.lotName,
    location: lot.location,
    totalCapacity: String(lot.totalCapacity),
    status: lot.status,
  };
}
