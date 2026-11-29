import { apiErrorMessage, isApiError } from '@/lib/api/errors';

const walletMessages: Record<string, string> = {
  WALLET_INACTIVE: 'This wallet is inactive, so deposits and wallet payments are unavailable.',
  INSUFFICIENT_WALLET_BALANCE: 'The wallet balance does not cover this parking payment.',
  WALLET_NOT_FOUND: 'The backend could not find a wallet for this account.',
  PAYMENT_INITIATION_FAILED:
    'The M-Pesa provider rejected the deposit initiation. No balance change was recorded.',
  INVALID_SESSION_STATUS:
    'The session must be awaiting payment before a wallet payment can be recorded.',
  PAYMENT_AMOUNT_EXCEEDS_DUE:
    'The session is already fully paid or the requested amount exceeds the balance due.',
  FORBIDDEN: 'Your role is not permitted to perform this wallet operation.',
  BAD_REQUEST: 'The backend rejected a wallet filter or request parameter.',
  VALIDATION_FAILED: 'Check the deposit amount and phone number, then try again.',
  NOT_FOUND: 'The backend could not resolve that payment attempt.',
};

export function walletServerMessage(error: unknown, fallback: string): string {
  if (!error) return fallback;

  for (const [code, message] of Object.entries(walletMessages)) {
    if (isApiError(error, code)) return message;
  }

  return apiErrorMessage(error, fallback);
}
