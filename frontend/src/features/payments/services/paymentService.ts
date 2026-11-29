import type { PaymentResponse, PaymentStatus } from '@/features/dashboard/types';
import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type { InitiatePaymentRequest, RecordCashPaymentRequest } from '../types';

export interface PaymentListParams {
  sessionId?: number;
  status?: PaymentStatus;
  page?: number;
  size?: number;
  sort?: string;
}

export interface SessionPaymentListParams extends PaymentListParams {
  sessionId: number;
}

export const PAYMENT_PAGE_SIZE = 10;
export const PAYMENT_HISTORY_SORT = 'createdAt,DESC';

async function listPayments(params: PaymentListParams = {}): Promise<PagedResult<PaymentResponse>> {
  const response = await apiClient.get<PaymentResponse[]>('/payments', {
    params: {
      ...(params.sessionId !== undefined ? { sessionId: params.sessionId } : {}),
      ...(params.status !== undefined ? { status: params.status } : {}),
      page: params.page ?? 0,
      size: params.size ?? PAYMENT_PAGE_SIZE,
      sort: params.sort ?? PAYMENT_HISTORY_SORT,
    },
  });
  return toPagedResult(response.data, response);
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

  list: listPayments,

  async listBySession(params: SessionPaymentListParams): Promise<PagedResult<PaymentResponse>> {
    return listPayments({ ...params, size: params.size ?? 200 });
  },
};
