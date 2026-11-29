import type {
  ParkingLotStatus as BackendParkingLotStatus,
  ParkingSessionResponse,
} from '@/features/dashboard/types';

export type { ParkingSessionResponse };
export type ParkingLotStatus = BackendParkingLotStatus;

export const PARKING_LOT_STATUSES: readonly ParkingLotStatus[] = ['ACTIVE', 'INACTIVE'];

export interface ParkingLotResponse {
  lotId: number;
  lotName: string;
  location: string;
  totalCapacity: number;
  status: ParkingLotStatus;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OccupancyResponse {
  lotId: number;
  lotName: string;
  status: ParkingLotStatus;
  totalCapacity: number;
  occupiedSpaces: number;
  availableSpaces: number;
}

export interface ParkingLotListParams {
  page: number;
  size: number;
  sort?: string;
}

export interface ParkingLotMutationValues {
  lotName: string;
  location: string;
  totalCapacity: number;
  status: ParkingLotStatus;
}

export interface ParkingLotFormValues {
  lotName: string;
  location: string;
  totalCapacity: string;
  status: ParkingLotStatus | '';
}

export interface SessionReportParams {
  lotId: number;
}

export interface SessionReportResponse {
  totalSessions: number;
  sessions: ParkingSessionResponse[];
}
