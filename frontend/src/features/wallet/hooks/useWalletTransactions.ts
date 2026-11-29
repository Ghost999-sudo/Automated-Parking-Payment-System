import { useQuery } from '@tanstack/react-query';
import { walletService, type WalletTransactionListParams } from '../services/walletService';

export function useWalletTransactions(params: WalletTransactionListParams) {
  const transactions = useQuery({
    queryKey: ['wallet', 'transactions', params],
    queryFn: () => walletService.getTransactions(params),
  });

  return { transactions, items: transactions.data?.items ?? [] };
}
