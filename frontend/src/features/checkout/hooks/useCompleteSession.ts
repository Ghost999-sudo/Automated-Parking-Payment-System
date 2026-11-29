import { useMutation, useQueryClient } from '@tanstack/react-query';
import { checkoutService } from '../services/checkoutService';

export function useCompleteSession() {
  const queryClient = useQueryClient();

  const complete = useMutation({
    mutationFn: (sessionId: number) => checkoutService.complete(sessionId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['checkout'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['sessions'] }),
        queryClient.invalidateQueries({ queryKey: ['parking-lots'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  return { complete };
}
