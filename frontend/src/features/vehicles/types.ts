import type {
  ParkingSessionResponse,
  VehicleResponse,
  VehicleType,
} from '@/features/dashboard/types';
import type { UserStatus } from '@/features/auth/types';
import type { UserRole } from '@/lib/auth/roles';

export type { ParkingSessionResponse, VehicleResponse, VehicleType };

export const VEHICLE_TYPES: readonly VehicleType[] = [
  'MOTORCYCLE',
  'SEDAN',
  'SUV',
  'PICKUP',
  'VAN',
  'BUS',
  'OTHER',
];

export interface VehicleListParams {
  plateNumber?: string;
  ownerId?: number;
  page: number;
  size: number;
  sort?: string;
}

export interface VehicleMutationValues {
  plateNumber: string;
  vehicleType: VehicleType;
  make?: string | null;
  model?: string | null;
  ownerId?: number | null;
}

export interface VehicleFormValues {
  plateNumber: string;
  vehicleType: VehicleType | '';
  make: string;
  model: string;
  ownerId: string;
}

export interface OwnerOption {
  userId: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
}

export interface VehicleHistoryParams {
  page: number;
  size: number;
  sort?: string;
}
