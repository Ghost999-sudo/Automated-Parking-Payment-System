import { useQuery } from '@tanstack/react-query';
import { checkoutService } from '../services/checkoutService';

export function useOutstanding(sessionId: number | null, enabled = true) {
  return useQuery({
    queryKey: ['checkout', 'outstanding', sessionId],
    queryFn: () => checkoutService.getOutstanding(sessionId as number),
    enabled: sessionId !== null && enabled,
  });
}
