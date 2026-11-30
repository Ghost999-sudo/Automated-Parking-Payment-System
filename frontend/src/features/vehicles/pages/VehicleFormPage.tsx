import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { useAuth } from '@/features/auth/authContext';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { apiErrorFields, apiErrorMessage, isApiError } from '@/lib/api/errors';
import { useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { VehicleForm } from '../components/VehicleForm';
import { useVehicleActions } from '../hooks/useVehicleActions';
import { useVehicleDetail } from '../hooks/useVehicleDetail';
import { useVehicleOwners } from '../hooks/useVehicleOwners';
import type { VehicleFormValues, VehicleMutationValues } from '../types';
import { toVehicleFormValues } from '../utils/validation';

export interface VehicleFormPageProps {
  mode: 'create' | 'edit';
}

export function VehicleFormPage({ mode }: VehicleFormPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const parsedId = Number(id);
  const vehicleId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;
  const returnTo = searchParams.get('returnTo') === '/operations' ? '/operations' : null;
  const canListOwners = user?.role === 'ADMIN';

  const { owners, ownerOptions } = useVehicleOwners(canListOwners);
  const detail = useVehicleDetail(mode === 'edit' ? vehicleId : null);
  const actions = useVehicleActions();

  const initialValues = useMemo<VehicleFormValues | undefined>(
    () =>
      mode === 'edit' && detail.detail.data ? toVehicleFormValues(detail.detail.data) : undefined,
    [mode, detail.detail.data],
  );

  const mutationError = actions.create.error ?? actions.update.error;
  const backendFields = apiErrorFields(mutationError);
  const fieldErrors = {
    plateNumber: isApiError(mutationError, 'VEHICLE_ALREADY_EXISTS')
      ? 'That registration number already exists.'
      : backendFields.plateNumber,
    vehicleType: backendFields.vehicleType,
    make: backendFields.make,
    model: backendFields.model,
    ownerId: isApiError(mutationError, 'INVALID_OWNER')
      ? 'The owner must be an active OWNER account in the backend.'
      : backendFields.ownerId,
  };
  const hasFieldError = Object.values(fieldErrors).some(Boolean);
  const serverMessage = mutationError
    ? hasFieldError
      ? null
      : apiErrorMessage(mutationError, 'The vehicle could not be saved.')
    : null;

  const submitting = actions.create.isPending || actions.update.isPending;

  const handleSubmit = (values: VehicleMutationValues) => {
    if (mode === 'create') {
      actions.create.mutate(values, {
        onSuccess: (created) => {
          if (returnTo) {
            const params = new URLSearchParams({
              registered: String(created.vehicleId),
              plate: created.plateNumber,
            });
            navigate(`${returnTo}?${params.toString()}`);
            return;
          }

          navigate(`/vehicles/${created.vehicleId}`);
        },
      });
      return;
    }

    if (vehicleId !== null) {
      actions.update.mutate(
        { vehicleId, values },
        { onSuccess: () => navigate(`/vehicles/${vehicleId}`) },
      );
    }
  };

  if (mode === 'edit' && vehicleId === null) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Vehicle management" title="Edit vehicle" />
        <Card title="Invalid vehicle">
          <p className="text-sm text-slate-600">That vehicle link is not valid.</p>
          <Button className="mt-4" onClick={() => navigate('/vehicles')}>
            Back to vehicles
          </Button>
        </Card>
      </div>
    );
  }

  const form = (
    <VehicleForm
      initialValues={initialValues}
      ownerOptions={ownerOptions}
      ownersLoading={owners.isLoading}
      ownersError={owners.error}
      canListOwners={canListOwners}
      submitLabel={mode === 'create' ? 'Register vehicle' : 'Save changes'}
      submitting={submitting}
      serverMessage={serverMessage}
      fieldErrors={fieldErrors}
      onSubmit={handleSubmit}
      onCancel={() => navigate(returnTo ?? '/vehicles')}
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vehicle management"
        title={mode === 'create' ? 'Register vehicle' : 'Edit vehicle'}
        description="The backend validates registration uniqueness and owner assignments."
      />

      {mode === 'create' ? (
        <Card
          title="Vehicle details"
          description="Registration number, type and optional owner assignment"
        >
          {form}
        </Card>
      ) : (
        <DashboardSection
          title="Vehicle details"
          description="Registration number, type and optional owner assignment"
          loading={detail.detail.isLoading}
          error={detail.detail.error}
          onRetry={() => void detail.detail.refetch()}
          empty={!initialValues}
          emptyTitle="Vehicle not found"
          emptyMessage="No vehicle record was returned for this link."
        >
          {initialValues ? form : null}
        </DashboardSection>
      )}
    </div>
  );
}
