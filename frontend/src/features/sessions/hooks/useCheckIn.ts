import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from '@/lib/api/errors';
import { sessionService } from '../services/sessionService';

export function useCheckIn() {
  const queryClient = useQueryClient();

  const checkIn = useMutation({
    mutationFn: sessionService.checkIn,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['sessions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
        queryClient.invalidateQueries({ queryKey: ['parking-lots'] }),
        queryClient.invalidateQueries({ queryKey: ['vehicles'] }),
      ]);
    },
  });

  return {
    checkIn,
    errorMessage: (error: unknown, fallback: string) => apiErrorMessage(error, fallback),
  };
}
