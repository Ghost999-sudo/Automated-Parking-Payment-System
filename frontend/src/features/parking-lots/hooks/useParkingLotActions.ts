import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from '@/lib/api/errors';
import { parkingLotService } from '../services/parkingLotService';
import type { ParkingLotMutationValues } from '../types';

export function useParkingLotActions() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['parking-lots'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (values: ParkingLotMutationValues) => parkingLotService.create(values),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ lotId, values }: { lotId: number; values: ParkingLotMutationValues }) =>
      parkingLotService.update(lotId, values),
    onSuccess: invalidate,
  });

  return {
    create,
    update,
    errorMessage: (error: unknown, fallback: string) => apiErrorMessage(error, fallback),
  };
}
