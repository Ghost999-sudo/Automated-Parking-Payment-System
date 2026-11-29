import type { CheckInSelection } from '../types';

export type CheckInFieldErrors = Partial<Record<keyof CheckInSelection, string>>;

export function validateCheckInSelection(selection: CheckInSelection): CheckInFieldErrors {
  const errors: CheckInFieldErrors = {};

  if (selection.vehicleId === null || !Number.isInteger(selection.vehicleId)) {
    errors.vehicleId = 'Choose a registered vehicle.';
  }

  if (selection.lotId === null || !Number.isInteger(selection.lotId)) {
    errors.lotId = 'Choose an active parking facility.';
  }

  return errors;
}
