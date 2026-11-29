import { useMutation } from '@tanstack/react-query';
import { ticketService } from '@/features/tickets/services/ticketService';
import { checkoutServerMessage } from '../utils/errors';

export function useTicketLookup() {
  const lookup = useMutation({
    mutationFn: (token: string) => ticketService.validate({ token }),
  });

  return {
    lookup,
    errorMessage: (error: unknown, fallback: string) => checkoutServerMessage(error, fallback),
  };
}
