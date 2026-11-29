import type { ParkingSessionResponse } from '@/features/dashboard/types';

export type { ParkingSessionResponse };

export interface CheckInRequestValues {
  vehicleId: number;
  lotId: number;
}

export interface CheckInSelection {
  vehicleId: number | null;
  lotId: number | null;
}

export interface CheckInResponse {
  session: ParkingSessionResponse;
  ticketToken: string;
  qrCodeDataUri: string;
}

export interface ActiveSessionListParams {
  page: number;
  size: number;
  sort?: string;
}
