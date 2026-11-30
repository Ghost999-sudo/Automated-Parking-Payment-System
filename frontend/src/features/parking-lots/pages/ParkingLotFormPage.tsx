import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { apiErrorFields, apiErrorMessage } from '@/lib/api/errors';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ParkingLotForm } from '../components/ParkingLotForm';
import { useParkingLotActions } from '../hooks/useParkingLotActions';
import { useParkingLotDetail } from '../hooks/useParkingLotDetail';
import type { ParkingLotFormValues, ParkingLotMutationValues } from '../types';
import { toParkingLotFormValues } from '../utils/validation';

export interface ParkingLotFormPageProps {
  mode: 'create' | 'edit';
}

export function ParkingLotFormPage({ mode }: ParkingLotFormPageProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const parsedId = Number(id);
  const lotId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

  const detail = useParkingLotDetail(mode === 'edit' ? lotId : null);
  const actions = useParkingLotActions();

  const initialValues = useMemo<ParkingLotFormValues | undefined>(
    () =>
      mode === 'edit' && detail.detail.data
        ? toParkingLotFormValues(detail.detail.data)
        : undefined,
    [mode, detail.detail.data],
  );

  const mutationError = actions.create.error ?? actions.update.error;
  const backendFields = apiErrorFields(mutationError);
  const fieldErrors = {
    lotName: backendFields.lotName,
    location: backendFields.location,
    totalCapacity: backendFields.totalCapacity,
    status: backendFields.status,
  };
  const hasFieldError = Object.values(fieldErrors).some(Boolean);
  const serverMessage = mutationError
    ? hasFieldError
      ? null
      : apiErrorMessage(mutationError, 'The parking facility could not be saved.')
    : null;

  const submitting = actions.create.isPending || actions.update.isPending;

  const handleSubmit = (values: ParkingLotMutationValues) => {
    if (mode === 'create') {
      actions.create.mutate(values, {
        onSuccess: (created) => navigate(`/parking-lots/${created.lotId}`),
      });
      return;
    }

    if (lotId !== null) {
      actions.update.mutate(
        { lotId, values },
        { onSuccess: () => navigate(`/parking-lots/${lotId}`) },
      );
    }
  };

  if (mode === 'edit' && lotId === null) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Parking lot management" title="Edit parking facility" />
        <Card title="Invalid facility">
          <p className="text-sm text-slate-600">That parking facility link is not valid.</p>
          <Button className="mt-4" onClick={() => navigate('/parking-lots')}>
            Back to parking lots
          </Button>
        </Card>
      </div>
    );
  }

  const form = (
    <ParkingLotForm
      initialValues={initialValues}
      submitLabel={mode === 'create' ? 'Create facility' : 'Save changes'}
      submitting={submitting}
      serverMessage={serverMessage}
      fieldErrors={fieldErrors}
      onSubmit={handleSubmit}
      onCancel={() => navigate('/parking-lots')}
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Parking lot management"
        title={mode === 'create' ? 'Create parking facility' : 'Edit parking facility'}
        description="The backend validates required fields, capacity and facility status."
      />

      {mode === 'create' ? (
        <Card title="Facility details" description="Name, location, capacity and status">
          {form}
        </Card>
      ) : (
        <DashboardSection
          title="Facility details"
          description="Name, location, capacity and status"
          loading={detail.detail.isLoading}
          error={detail.detail.error}
          onRetry={() => void detail.detail.refetch()}
          empty={!initialValues}
          emptyTitle="Facility not found"
          emptyMessage="No facility record was returned for this link."
        >
          {initialValues ? form : null}
        </DashboardSection>
      )}
    </div>
  );
}
