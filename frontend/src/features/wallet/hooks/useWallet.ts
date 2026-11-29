import { useQuery } from '@tanstack/react-query';
import { walletService } from '../services/walletService';

export function useWallet() {
  return useQuery({
    queryKey: ['wallet', 'current'],
    queryFn: walletService.getWallet,
  });
}
