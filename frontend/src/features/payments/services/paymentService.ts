import type { PaymentResponse } from '@/features/dashboard/types';
import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type { InitiatePaymentRequest, RecordCashPaymentRequest } from '../types';

export interface PaymentListParams {
  sessionId: number;
  page?: number;
  size?: number;
  sort?: string;
}

export const paymentService = {
  async initiateMpesa(
    values: InitiatePaymentRequest,
    idempotencyKey: string,
  ): Promise<PaymentResponse> {
    const response = await apiClient.post<PaymentResponse>('/payments/mpesa', values, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return response.data;
  },

  async payWithWallet(values: InitiatePaymentRequest): Promise<PaymentResponse> {
    const response = await apiClient.post<PaymentResponse>('/payments/wallet', values);
    return response.data;
  },

  async recordCash(values: RecordCashPaymentRequest): Promise<PaymentResponse> {
    const response = await apiClient.post<PaymentResponse>('/payments/cash', values);
    return response.data;
  },

  async getById(paymentId: number): Promise<PaymentResponse> {
    const response = await apiClient.get<PaymentResponse>(`/payments/${paymentId}`);
    return response.data;
  },

  async listBySession(params: PaymentListParams): Promise<PagedResult<PaymentResponse>> {
    const response = await apiClient.get<PaymentResponse[]>('/payments', {
      params: {
        sessionId: params.sessionId,
        page: params.page ?? 0,
        size: params.size ?? 200,
        sort: params.sort ?? 'createdAt,DESC',
      },
    });
    return toPagedResult(response.data, response);
  },
};
