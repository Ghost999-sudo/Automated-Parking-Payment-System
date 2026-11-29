import { useMutation, useQueryClient } from '@tanstack/react-query';
import { paymentService } from '@/features/payments/services/paymentService';
import type { PaymentResponse } from '@/features/dashboard/types';

interface MpesaPaymentValues {
  sessionId: number;
  phoneNumber: string;
  idempotencyKey: string;
}

export function useCheckoutPayment() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['checkout'] }),
      queryClient.invalidateQueries({ queryKey: ['payments'] }),
      queryClient.invalidateQueries({ queryKey: ['sessions'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const recordCash = useMutation({
    mutationFn: (sessionId: number) => paymentService.recordCash({ sessionId }),
    onSuccess: invalidate,
  });

  const initiateMpesa = useMutation({
    mutationFn: ({ sessionId, phoneNumber, idempotencyKey }: MpesaPaymentValues) =>
      paymentService.initiateMpesa({ sessionId, phoneNumber }, idempotencyKey),
    onSuccess: invalidate,
  });

  return { recordCash, initiateMpesa, invalidate };
}

export type CheckoutPaymentResult = PaymentResponse;
