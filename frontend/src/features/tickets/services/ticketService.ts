import { apiClient } from '@/lib/api/client';
import type { TicketResponse, TicketValidationRequest, TicketValidationResponse } from '../types';

export const ticketService = {
  async generate(sessionId: number): Promise<TicketResponse> {
    const response = await apiClient.post<TicketResponse>('/tickets/generate', { sessionId });
    return response.data;
  },

  async validate(values: TicketValidationRequest): Promise<TicketValidationResponse> {
    const response = await apiClient.post<TicketValidationResponse>('/tickets/validate', {
      token: values.token.trim(),
    });
    return response.data;
  },
};
