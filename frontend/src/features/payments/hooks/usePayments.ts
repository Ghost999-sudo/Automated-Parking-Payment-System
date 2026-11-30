import { useQuery } from '@tanstack/react-query';
import type { PaymentStatus } from '@/features/dashboard/types';
import {
  PAYMENT_HISTORY_SORT,
  PAYMENT_PAGE_SIZE,
  paymentService,
} from '../services/paymentService';

export interface PaymentHistoryFilters {
  sessionId: number | null;
  status: PaymentStatus | '';
  sort: string;
  page: number;
}

export function usePayments(filters: PaymentHistoryFilters, enabled = true) {
  const payments = useQuery({
    queryKey: ['payments', 'list', filters],
    queryFn: () =>
      paymentService.list({
        sessionId: filters.sessionId ?? undefined,
        status: filters.status || undefined,
        page: filters.page,
        size: PAYMENT_PAGE_SIZE,
        sort: filters.sort || PAYMENT_HISTORY_SORT,
      }),
    enabled,
  });

  return { payments, items: enabled ? (payments.data?.items ?? []) : [] };
}
