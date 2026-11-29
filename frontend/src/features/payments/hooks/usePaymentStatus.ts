import { useQuery } from '@tanstack/react-query';
import { paymentService } from '../services/paymentService';
import { isTerminalPaymentStatus } from '../utils/paymentStatus';

export const PAYMENT_POLL_INTERVAL_MS = 2000;

export function usePaymentStatus(paymentId: number | null) {
  return useQuery({
    queryKey: ['payments', 'status', paymentId],
    queryFn: () => paymentService.getById(paymentId as number),
    enabled: paymentId !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.paymentStatus;
      return status && !isTerminalPaymentStatus(status) ? PAYMENT_POLL_INTERVAL_MS : false;
    },
    refetchIntervalInBackground: false,
  });
}
