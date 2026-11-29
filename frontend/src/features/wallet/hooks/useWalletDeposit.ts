import { useMutation } from '@tanstack/react-query';
import { walletService } from '../services/walletService';

/**
 * Deposit initiation only. Balance and ledger queries are refreshed explicitly
 * after the user confirms the STK prompt, so initiation is never shown as a credit.
 */
export function useWalletDeposit() {
  return useMutation({
    mutationFn: walletService.deposit,
  });
}
