import type { WalletResponse, WalletTransactionResponse } from '@/features/dashboard/types';
import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type { DepositRequest, DepositResponse } from '../types';
import { WALLET_PAGE_SIZE, WALLET_SORT } from '../types';

export interface WalletTransactionListParams {
  page?: number;
  size?: number;
  sort?: string;
}

export const walletService = {
  async getWallet(): Promise<WalletResponse> {
    const response = await apiClient.get<WalletResponse>('/wallet');
    return response.data;
  },

  async getTransactions(
    params: WalletTransactionListParams = {},
  ): Promise<PagedResult<WalletTransactionResponse>> {
    const response = await apiClient.get<WalletTransactionResponse[]>('/wallet/transactions', {
      params: {
        page: params.page ?? 0,
        size: params.size ?? WALLET_PAGE_SIZE,
        sort: params.sort ?? WALLET_SORT,
      },
    });
    return toPagedResult(response.data, response);
  },

  async deposit(values: DepositRequest): Promise<DepositResponse> {
    const response = await apiClient.post<DepositResponse>('/wallet/deposit', values);
    return response.data;
  },
};
