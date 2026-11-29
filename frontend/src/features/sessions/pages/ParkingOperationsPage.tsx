import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DataTable } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { Pagination } from '@/components/common/Pagination';
import { SearchField } from '@/components/common/SearchField';
import { Select } from '@/components/common/Select';
import { DashboardSection } from '@/features/dashboard/components/DashboardSection';
import { sessionColumns } from '@/features/dashboard/components/dashboardColumns';
import { VEHICLE_TYPE_LABELS } from '@/features/dashboard/utils/status';
import { formatCount } from '@/lib/format';
import { CarFront, Plus, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TicketCard } from '../components/TicketCard';
import { useActiveSessions, ACTIVE_SESSION_PAGE_SIZE } from '../hooks/useActiveSessions';
import { useCheckIn } from '../hooks/useCheckIn';
import { useCheckInLots } from '../hooks/useCheckInLots';
import {
  CHECK_IN_VEHICLE_PAGE_SIZE,
  useCheckInVehicleSearch,
} from '../hooks/useCheckInVehicleSearch';
import type { CheckInFieldErrors } from '../utils/validation';
import { validateCheckInSelection } from '../utils/validation';
import { checkInServerMessage } from '../utils/errors';
import type { CheckInResponse } from '../types';

export function ParkingOperationsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSessions = useActiveSessions();
  const checkIn = useCheckIn();
  const vehicleSearch = useCheckInVehicleSearch();
  const { searchInput: vehicleSearchInput, setSearchInput: setVehicleSearchInput } = vehicleSearch;

  const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
  const [selectedLotId, setSelectedLotId] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<CheckInFieldErrors>({});
  const [ticket, setTicket] = useState<CheckInResponse | null>(null);

  const lots = useCheckInLots(selectedLotId);
  const selectedVehicle = vehicleSearch.vehicles.find(
    (vehicle) => vehicle.vehicleId === selectedVehicleId,
  );

  const registeredVehicleId = Number(searchParams.get('registered'));
  const registeredPlate = searchParams.get('plate');

  useEffect(() => {
    if (registeredPlate && !vehicleSearchInput) {
      setVehicleSearchInput(registeredPlate);
    }
  }, [registeredPlate, vehicleSearchInput, setVehicleSearchInput]);

  useEffect(() => {
    if (!Number.isInteger(registeredVehicleId) || registeredVehicleId <= 0) return;

    const registered = vehicleSearch.vehicles.find(
      (vehicle) => vehicle.vehicleId === registeredVehicleId,
    );
    if (!registered) return;

    setSelectedVehicleId(registered.vehicleId);
    setSearchParams(new URLSearchParams(), { replace: true });
  }, [registeredVehicleId, vehicleSearch.vehicles, setSearchParams]);

  const submitCheckIn = () => {
    const errors = validateCheckInSelection({ vehicleId: selectedVehicleId, lotId: selectedLotId });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || selectedVehicleId === null || selectedLotId === null) {
      return;
    }

    checkIn.checkIn.mutate(
      { vehicleId: selectedVehicleId, lotId: selectedLotId },
      {
        onSuccess: (result) => {
          setTicket(result);
          setSelectedVehicleId(null);
          setSelectedLotId(null);
          setFieldErrors({});
          void activeSessions.refetch();
        },
      },
    );
  };

  const startAnotherCheckIn = () => {
    setTicket(null);
    setSelectedVehicleId(null);
    setSelectedLotId(null);
    setFieldErrors({});
    vehicleSearch.setSearchInput('');
  };

  const mutationError = checkIn.checkIn.error;
  const serverMessage = mutationError
    ? checkInServerMessage(mutationError, 'The vehicle could not be checked in.')
    : null;

  const vehicleTotal = vehicleSearch.list.data?.total ?? 0;
  const sessionTotal = activeSessions.list.data?.total ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Parking operations"
        title="Parking Operations"
        description="Search a registered vehicle, choose an active facility, and let the backend create the session and QR ticket."
        actions={
          <Button
            leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
            onClick={() => navigate('/vehicles/new?returnTo=/operations')}
          >
            Register new vehicle
          </Button>
        }
      />

      {ticket ? (
        <TicketCard
          result={ticket}
          onPrint={() => {
            if (typeof window.print === 'function') window.print();
          }}
          onNewCheckIn={startAnotherCheckIn}
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="space-y-6">
            <Card
              title="1. Find a vehicle"
              description="Registration search is performed by the backend. Vehicle type is confirmed from the registered record."
              actions={
                <Button
                  variant="secondary"
                  size="sm"
                  loading={vehicleSearch.list.isFetching && !vehicleSearch.list.isLoading}
                  leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
                  onClick={() => void vehicleSearch.refetch()}
                >
                  Refresh
                </Button>
              }
              bodyClassName="p-0"
            >
              <div className="p-5 pb-4">
                <SearchField
                  hideLabel
                  label="Search by registration number"
                  placeholder="Search registration number"
                  value={vehicleSearch.searchInput}
                  onChange={(event) => vehicleSearch.setSearchInput(event.target.value)}
                  maxLength={20}
                />
                {selectedVehicle && (
                  <p className="mt-3 rounded-control bg-brand-50 px-3 py-2 text-xs text-brand-700">
                    Selected: <span className="font-semibold">{selectedVehicle.plateNumber}</span> ·{' '}
                    {VEHICLE_TYPE_LABELS[selectedVehicle.vehicleType]} · Owner{' '}
                    {selectedVehicle.ownerId ?? 'unassigned'}
                  </p>
                )}
                {fieldErrors.vehicleId && (
                  <p role="alert" className="mt-3 text-xs font-medium text-danger-700">
                    {fieldErrors.vehicleId}
                  </p>
                )}
              </div>

              <DashboardSection
                title="Vehicle results"
                loading={vehicleSearch.list.isLoading}
                error={vehicleSearch.list.error}
                onRetry={() => void vehicleSearch.refetch()}
                empty={vehicleSearch.list.isSuccess && vehicleSearch.vehicles.length === 0}
                emptyTitle="No vehicles found"
                emptyMessage="Search by registration number, or register a new vehicle first."
                skeletonRows={3}
                bodyClassName="p-0"
                className="rounded-none border-x-0 border-b-0 shadow-none"
              >
                <ul className="divide-y divide-border">
                  {vehicleSearch.vehicles.map((vehicle) => {
                    const selected = vehicle.vehicleId === selectedVehicleId;
                    return (
                      <li key={vehicle.vehicleId}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            setSelectedVehicleId(vehicle.vehicleId);
                            setFieldErrors((current) => ({ ...current, vehicleId: undefined }));
                          }}
                          className={`flex w-full flex-col gap-1 px-5 py-3 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${
                            selected ? 'bg-brand-50' : 'hover:bg-surface-muted'
                          }`}
                        >
                          <span className="text-sm font-semibold text-ink-900">
                            {vehicle.plateNumber}
                          </span>
                          <span className="text-xs text-slate-500">
                            {VEHICLE_TYPE_LABELS[vehicle.vehicleType]} · Owner{' '}
                            {vehicle.ownerId ?? 'unassigned'}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {vehicleTotal > CHECK_IN_VEHICLE_PAGE_SIZE && (
                  <Pagination
                    page={vehicleSearch.page + 1}
                    pageSize={CHECK_IN_VEHICLE_PAGE_SIZE}
                    total={vehicleTotal}
                    onPageChange={(page) => vehicleSearch.setPage(page - 1)}
                  />
                )}
              </DashboardSection>
            </Card>

            <DashboardSection
              title="2. Select an active facility"
              description="Inactive facilities are excluded because the backend rejects check-ins to them."
              loading={lots.list.isLoading}
              error={lots.list.error}
              onRetry={() => void lots.refetch()}
              empty={lots.list.isSuccess && lots.activeLots.length === 0}
              emptyTitle="No active facilities"
              emptyMessage="An administrator must activate a parking facility before check-ins can be made."
            >
              <Select
                label="Parking facility"
                value={selectedLotId === null ? '' : String(selectedLotId)}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedLotId(value ? Number(value) : null);
                  setFieldErrors((current) => ({ ...current, lotId: undefined }));
                }}
                options={lots.activeLots.map((lot) => ({
                  value: String(lot.lotId),
                  label: `${lot.lotName} — ${lot.location}`,
                }))}
                placeholder="Select a facility"
                error={fieldErrors.lotId}
                required
              />

              {selectedLotId !== null && (
                <div className="mt-4 rounded-control bg-surface-muted px-4 py-3 text-xs text-slate-600">
                  {lots.occupancy.isLoading ? (
                    <p>Checking live capacity…</p>
                  ) : lots.occupancy.error ? (
                    <p role="alert" className="text-danger-700">
                      Live occupancy could not be loaded. The backend will still validate capacity
                      at check-in.
                    </p>
                  ) : lots.occupancy.data ? (
                    <div className="flex flex-wrap gap-x-5 gap-y-1">
                      <span>
                        Capacity{' '}
                        <span className="font-semibold text-ink-900">
                          {formatCount(lots.occupancy.data.totalCapacity)}
                        </span>
                      </span>
                      <span>
                        Occupied{' '}
                        <span className="font-semibold text-ink-900">
                          {formatCount(lots.occupancy.data.occupiedSpaces)}
                        </span>
                      </span>
                      <span>
                        Available{' '}
                        <span className="font-semibold text-ink-900">
                          {formatCount(lots.occupancy.data.availableSpaces)}
                        </span>
                      </span>
                    </div>
                  ) : null}
                </div>
              )}
            </DashboardSection>

            <Card
              title="3. Confirm check-in"
              description="Entry time, attendant, currency, pricing and the QR ticket are generated by the backend."
            >
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Vehicle
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">
                    {selectedVehicle?.plateNumber ?? 'Not selected'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Vehicle type
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">
                    {selectedVehicle ? VEHICLE_TYPE_LABELS[selectedVehicle.vehicleType] : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Facility
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">
                    {lots.selectedLot?.lotName ?? 'Not selected'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Entry time
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-ink-900">Set by the backend</dd>
                </div>
              </dl>

              {serverMessage && (
                <p
                  role="alert"
                  className="mt-5 rounded-control bg-danger-50 px-4 py-3 text-sm text-danger-700"
                >
                  {serverMessage}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-5">
                <Button
                  type="button"
                  loading={checkIn.checkIn.isPending}
                  leftIcon={<CarFront aria-hidden="true" className="h-4 w-4" />}
                  onClick={submitCheckIn}
                >
                  Check in vehicle
                </Button>
                <p className="text-xs text-slate-500">
                  The backend blocks duplicate active sessions, full or inactive facilities and
                  missing pricing rules.
                </p>
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <DashboardSection
              title="Active sessions"
              description="The ten most recent active or awaiting-payment sessions from the backend."
              loading={activeSessions.list.isLoading}
              error={activeSessions.list.error}
              onRetry={() => void activeSessions.refetch()}
              empty={activeSessions.list.isSuccess && activeSessions.sessions.length === 0}
              emptyTitle="No active sessions"
              emptyMessage="Checked-in vehicles will appear here until checkout is completed."
              actions={
                <span className="inline-flex items-center gap-2 text-xs text-slate-500">
                  <Badge tone="info" dot>
                    Live
                  </Badge>
                  {formatCount(sessionTotal)} total
                </span>
              }
              bodyClassName="p-0"
            >
              <DataTable
                columns={sessionColumns}
                data={activeSessions.sessions}
                getRowId={(row) => row.sessionId}
                caption="Active parking sessions"
              />
              {sessionTotal > ACTIVE_SESSION_PAGE_SIZE && (
                <Pagination
                  page={activeSessions.page + 1}
                  pageSize={ACTIVE_SESSION_PAGE_SIZE}
                  total={sessionTotal}
                  onPageChange={(page) => activeSessions.setPage(page - 1)}
                />
              )}
            </DashboardSection>

            <Card title="Check-in rules" description="Enforced by the backend, not by this form.">
              <ul className="space-y-2 text-sm text-slate-600">
                <li>• A vehicle cannot have two active sessions at the same facility.</li>
                <li>• The facility must be active and have available capacity.</li>
                <li>• An active pricing rule must apply to the vehicle type and facility.</li>
                <li>• The QR ticket is issued by the backend; it is never generated locally.</li>
              </ul>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
