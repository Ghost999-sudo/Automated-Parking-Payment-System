import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { checkoutService } from '../services/checkoutService';

export function useCheckoutQuote(sessionId: number | null, enabled = true) {
  const queryClient = useQueryClient();

  const estimate = useQuery({
    queryKey: ['checkout', 'estimate', sessionId],
    queryFn: () => checkoutService.estimate(sessionId as number),
    enabled: sessionId !== null && enabled,
  });

  const quote = useMutation({
    mutationFn: (id: number) => checkoutService.quote(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['checkout'] }),
        queryClient.invalidateQueries({ queryKey: ['payments'] }),
        queryClient.invalidateQueries({ queryKey: ['sessions'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
      ]);
    },
  });

  return { estimate, quote };
}
