import { useQuery } from '@tanstack/react-query';
import { checkoutService } from '../services/checkoutService';

export function useCheckoutSession(sessionId: number | null) {
  const session = useQuery({
    queryKey: ['checkout', 'session', sessionId],
    queryFn: () => checkoutService.getSession(sessionId as number),
    enabled: sessionId !== null,
  });

  return { session, data: session.data ?? null };
}
