import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { useEffect, useState, type FormEvent } from 'react';
import {
  PARKING_LOT_STATUSES,
  type ParkingLotFormValues,
  type ParkingLotMutationValues,
  type ParkingLotStatus,
} from '../types';
import { toParkingLotMutationValues, validateParkingLotForm } from '../utils/validation';

const statusOptions = PARKING_LOT_STATUSES.map((value) => ({
  value,
  label: value === 'ACTIVE' ? 'Active' : 'Inactive',
}));

export interface ParkingLotFormProps {
  initialValues?: ParkingLotFormValues;
  submitLabel: string;
  submitting: boolean;
  serverMessage: string | null;
  fieldErrors: Partial<Record<keyof ParkingLotFormValues, string>>;
  onSubmit: (values: ParkingLotMutationValues) => void;
  onCancel: () => void;
}

const emptyValues: ParkingLotFormValues = {
  lotName: '',
  location: '',
  totalCapacity: '',
  status: 'ACTIVE',
};

export function ParkingLotForm({
  initialValues = emptyValues,
  submitLabel,
  submitting,
  serverMessage,
  fieldErrors,
  onSubmit,
  onCancel,
}: ParkingLotFormProps) {
  const [values, setValues] = useState<ParkingLotFormValues>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof ParkingLotFormValues, string>>>({});

  useEffect(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  const setField = <K extends keyof ParkingLotFormValues>(
    field: K,
    value: ParkingLotFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateParkingLotForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    onSubmit(toParkingLotMutationValues(values));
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
          label="Facility name"
          value={values.lotName}
          onChange={(event) => setField('lotName', event.target.value)}
          maxLength={150}
          error={errors.lotName ?? fieldErrors.lotName}
          required
        />
        <Input
          label="Location"
          value={values.location}
          onChange={(event) => setField('location', event.target.value)}
          maxLength={255}
          error={errors.location ?? fieldErrors.location}
          required
        />
        <Input
          label="Total capacity"
          type="number"
          min={1}
          step={1}
          value={values.totalCapacity}
          onChange={(event) => setField('totalCapacity', event.target.value)}
          hint="Backend requires at least one space."
          error={errors.totalCapacity ?? fieldErrors.totalCapacity}
          required
        />
        <Select
          label="Status"
          value={values.status}
          onChange={(event) => setField('status', event.target.value as ParkingLotStatus)}
          options={statusOptions}
          error={errors.status ?? fieldErrors.status}
          required
        />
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
