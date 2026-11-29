import { Badge, type BadgeTone } from '@/components/common/Badge';
import type { DataTableColumn } from '@/components/common/DataTable';
import { formatCurrency, formatDateTime } from '@/lib/format';
import type {
  OutstandingPaymentResponse,
  ParkingSessionResponse,
  PaymentResponse,
  VehicleResponse,
  WalletTransactionResponse,
} from '../types';
import {
  humanizeStatus,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_TONES,
  SESSION_STATUS_TONES,
  VEHICLE_TYPE_LABELS,
  WALLET_TRANSACTION_LABELS,
} from '../utils/status';

const walletTransactionTones: Record<WalletTransactionResponse['transactionType'], BadgeTone> = {
  DEPOSIT: 'success',
  PARKING_DEDUCTION: 'info',
  REFUND: 'warning',
};

export const paymentColumns: DataTableColumn<PaymentResponse>[] = [
  { id: 'receipt', header: 'Receipt', cell: (row) => row.receiptNumber },
  {
    id: 'amount',
    header: 'Amount',
    cell: (row) => formatCurrency(row.amount, row.currency),
  },
  {
    id: 'method',
    header: 'Method',
    cell: (row) => PAYMENT_METHOD_LABELS[row.paymentMethod],
  },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge tone={PAYMENT_STATUS_TONES[row.paymentStatus]} dot>
        {humanizeStatus(row.paymentStatus)}
      </Badge>
    ),
  },
  { id: 'paid-at', header: 'Paid at', cell: (row) => formatDateTime(row.paidAt) },
];

export const sessionColumns: DataTableColumn<ParkingSessionResponse>[] = [
  { id: 'plate', header: 'Plate', cell: (row) => row.plateNumber },
  { id: 'lot', header: 'Lot', cell: (row) => row.lotName },
  { id: 'entry', header: 'Entry', cell: (row) => formatDateTime(row.entryTime) },
  {
    id: 'status',
    header: 'Status',
    cell: (row) => (
      <Badge tone={SESSION_STATUS_TONES[row.status]} dot>
        {humanizeStatus(row.status)}
      </Badge>
    ),
  },
  {
    id: 'fee',
    header: 'Fee',
    cell: (row) => formatCurrency(row.calculatedFee, row.currency),
  },
];

export const outstandingColumns: DataTableColumn<OutstandingPaymentResponse>[] = [
  { id: 'plate', header: 'Plate', cell: (row) => row.plateNumber },
  { id: 'lot', header: 'Lot', cell: (row) => row.lotName },
  { id: 'entry', header: 'Entry', cell: (row) => formatDateTime(row.entryTime) },
  {
    id: 'quoted',
    header: 'Quoted',
    cell: (row) => formatCurrency(row.quotedFee, 'KES'),
  },
  { id: 'paid', header: 'Paid', cell: (row) => formatCurrency(row.paidAmount, 'KES') },
  {
    id: 'outstanding',
    header: 'Outstanding',
    cell: (row) => (
      <span className="font-semibold text-danger-700">
        {formatCurrency(row.outstandingAmount, 'KES')}
      </span>
    ),
  },
];

export const vehicleColumns: DataTableColumn<VehicleResponse>[] = [
  { id: 'plate', header: 'Plate', cell: (row) => row.plateNumber },
  {
    id: 'type',
    header: 'Type',
    cell: (row) => VEHICLE_TYPE_LABELS[row.vehicleType],
  },
  {
    id: 'details',
    header: 'Details',
    cell: (row) => [row.make, row.model].filter(Boolean).join(' ') || '—',
  },
  {
    id: 'registered',
    header: 'Registered',
    cell: (row) => formatDateTime(row.createdAt),
  },
];

export const walletTransactionColumns: DataTableColumn<WalletTransactionResponse>[] = [
  {
    id: 'date',
    header: 'Date',
    cell: (row) => formatDateTime(row.createdAt),
  },
  {
    id: 'type',
    header: 'Type',
    cell: (row) => (
      <Badge tone={walletTransactionTones[row.transactionType]} dot>
        {WALLET_TRANSACTION_LABELS[row.transactionType]}
      </Badge>
    ),
  },
  { id: 'reference', header: 'Reference', cell: (row) => row.referenceCode },
  {
    id: 'amount',
    header: 'Amount',
    cell: (row) => formatCurrency(row.amount, 'KES'),
  },
  {
    id: 'balance',
    header: 'Balance after',
    cell: (row) => formatCurrency(row.balanceAfter, 'KES'),
  },
];
