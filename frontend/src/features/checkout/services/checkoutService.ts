import type { PaymentReportResponse } from '@/features/dashboard/types';
import { apiClient } from '@/lib/api/client';
import type { CheckoutQuoteResponse, CheckoutSession, OutstandingPaymentResponse } from '../types';

export const checkoutService = {
  async getSession(sessionId: number): Promise<CheckoutSession> {
    const response = await apiClient.get<CheckoutSession>(`/sessions/${sessionId}`);
    return response.data;
  },

  async estimate(sessionId: number): Promise<CheckoutQuoteResponse> {
    const response = await apiClient.get<CheckoutQuoteResponse>(`/sessions/${sessionId}/estimate`);
    return response.data;
  },

  async quote(sessionId: number): Promise<CheckoutQuoteResponse> {
    const response = await apiClient.post<CheckoutQuoteResponse>(
      `/sessions/${sessionId}/checkout-quote`,
    );
    return response.data;
  },

  async complete(sessionId: number): Promise<CheckoutSession> {
    const response = await apiClient.post<CheckoutSession>(`/sessions/${sessionId}/complete`);
    return response.data;
  },

  async getOutstanding(sessionId: number): Promise<OutstandingPaymentResponse | null> {
    const response = await apiClient.get<PaymentReportResponse>('/reports/payments');
    return response.data.outstanding.find((item) => item.sessionId === sessionId) ?? null;
  },
};
