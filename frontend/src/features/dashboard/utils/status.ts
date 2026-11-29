import type { BadgeTone } from '@/components/common/Badge';
import type {
  ParkingSessionStatus,
  PaymentMethod,
  PaymentStatus,
  VehicleType,
  WalletTransactionType,
} from '../types';

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, BadgeTone> = {
  INITIATED: 'warning',
  PENDING: 'warning',
  SUCCESS: 'success',
  FAILED: 'danger',
  REVERSED: 'danger',
};

export const SESSION_STATUS_TONES: Record<ParkingSessionStatus, BadgeTone> = {
  ACTIVE: 'info',
  AWAITING_PAYMENT: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  MPESA: 'M-Pesa',
  WALLET: 'Wallet',
  CASH: 'Cash',
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  MOTORCYCLE: 'Motorcycle',
  SEDAN: 'Sedan',
  SUV: 'SUV',
  PICKUP: 'Pickup',
  VAN: 'Van',
  BUS: 'Bus',
  OTHER: 'Other',
};

export const WALLET_TRANSACTION_LABELS: Record<WalletTransactionType, string> = {
  DEPOSIT: 'Deposit',
  PARKING_DEDUCTION: 'Parking payment',
  REFUND: 'Refund',
};

export function humanizeStatus(status: string): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
