import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from '@/lib/api/errors';
import { vehicleService } from '../services/vehicleService';
import type { VehicleMutationValues } from '../types';

export function useVehicleActions() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (values: VehicleMutationValues) => vehicleService.create(values),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ vehicleId, values }: { vehicleId: number; values: VehicleMutationValues }) =>
      vehicleService.update(vehicleId, values),
    onSuccess: invalidate,
  });

  return {
    create,
    update,
    errorMessage: (error: unknown, fallback: string) => apiErrorMessage(error, fallback),
  };
}
