import type { ParkingSessionStatus } from '@/features/dashboard/types';

export type TicketEventType = 'GENERATED' | 'REISSUED' | 'INVALIDATED';

export interface TicketValidationRequest {
  token: string;
}

export interface TicketValidationResponse {
  valid: boolean;
  sessionId: number;
  sessionStatus: ParkingSessionStatus;
  plateNumber: string | null;
  lotName: string | null;
  entryTime: string;
}

export interface TicketResponse {
  sessionId: number;
  token: string;
  qrCodeDataUri: string;
  eventType: TicketEventType;
  issuedAt: string;
}
