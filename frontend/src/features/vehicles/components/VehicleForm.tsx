import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { VEHICLE_TYPE_LABELS } from '@/features/dashboard/utils/status';
import { useEffect, useState, type FormEvent } from 'react';
import type { OwnerOption, VehicleFormValues, VehicleMutationValues, VehicleType } from '../types';
import { VEHICLE_TYPES } from '../types';
import { toVehicleMutationValues, validateVehicleForm } from '../utils/validation';

const vehicleTypeOptions = VEHICLE_TYPES.map((value) => ({
  value,
  label: VEHICLE_TYPE_LABELS[value],
}));

export interface VehicleFormProps {
  initialValues?: VehicleFormValues;
  ownerOptions: OwnerOption[];
  ownersLoading: boolean;
  ownersError: unknown;
  canListOwners: boolean;
  submitLabel: string;
  submitting: boolean;
  serverMessage: string | null;
  fieldErrors: Partial<Record<keyof VehicleFormValues, string>>;
  onSubmit: (values: VehicleMutationValues) => void;
  onCancel: () => void;
}

const emptyValues: VehicleFormValues = {
  plateNumber: '',
  vehicleType: '',
  make: '',
  model: '',
  ownerId: '',
};

export function VehicleForm({
  initialValues = emptyValues,
  ownerOptions,
  ownersLoading,
  ownersError,
  canListOwners,
  submitLabel,
  submitting,
  serverMessage,
  fieldErrors,
  onSubmit,
  onCancel,
}: VehicleFormProps) {
  const [values, setValues] = useState<VehicleFormValues>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof VehicleFormValues, string>>>({});

  useEffect(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  const setField = <K extends keyof VehicleFormValues>(field: K, value: VehicleFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateVehicleForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    onSubmit(toVehicleMutationValues(values));
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      {serverMessage && (
        <p role="alert" className="rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700">
          {serverMessage}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Registration number"
          value={values.plateNumber}
          onChange={(event) => setField('plateNumber', event.target.value)}
          maxLength={20}
          autoComplete="off"
          hint="The backend converts this to uppercase and removes spaces."
          error={errors.plateNumber ?? fieldErrors.plateNumber}
          required
        />
        <Select
          label="Vehicle type"
          value={values.vehicleType}
          onChange={(event) => setField('vehicleType', event.target.value as VehicleType | '')}
          options={vehicleTypeOptions}
          placeholder="Select a vehicle type"
          error={errors.vehicleType ?? fieldErrors.vehicleType}
          required
        />
        <Input
          label="Make"
          value={values.make}
          onChange={(event) => setField('make', event.target.value)}
          maxLength={100}
          hint="Optional"
          error={errors.make ?? fieldErrors.make}
        />
        <Input
          label="Model"
          value={values.model}
          onChange={(event) => setField('model', event.target.value)}
          maxLength={100}
          hint="Optional"
          error={errors.model ?? fieldErrors.model}
        />
      </div>

      <div>
        <Input
          label="Owner ID"
          value={values.ownerId}
          onChange={(event) => setField('ownerId', event.target.value)}
          inputMode="numeric"
          list={canListOwners ? 'vehicle-owner-options' : undefined}
          hint={
            canListOwners
              ? 'Optional. Choose an active owner from the backend list, or enter a known owner ID.'
              : 'Optional. Enter a known active owner ID, or leave blank for an unassigned vehicle.'
          }
          error={errors.ownerId ?? fieldErrors.ownerId}
        />
        {canListOwners && (
          <>
            <datalist id="vehicle-owner-options">
              {ownerOptions.map((owner) => (
                <option
                  key={owner.userId}
                  value={owner.userId}
                  label={`${owner.fullName} (${owner.email})`}
                />
              ))}
            </datalist>
            {ownersLoading && <p className="mt-2 text-xs text-slate-500">Loading active owners…</p>}
            {ownersError && (
              <p role="alert" className="mt-2 text-xs text-danger-700">
                The owner list could not be loaded. You can still enter a known owner ID.
              </p>
            )}
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-3 border-t border-border pt-5">
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
