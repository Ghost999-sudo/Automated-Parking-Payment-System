import { useQuery } from '@tanstack/react-query';
import { paymentService } from '@/features/payments/services/paymentService';

export function useSessionPayments(sessionId: number | null) {
  const payments = useQuery({
    queryKey: ['payments', 'session', sessionId],
    queryFn: () => paymentService.listBySession({ sessionId: sessionId as number }),
    enabled: sessionId !== null,
  });

  return { payments, items: payments.data?.items ?? [] };
}
