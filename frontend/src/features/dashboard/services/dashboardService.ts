import { apiClient } from '@/lib/api/client';
import { readPaginationMeta, type PaginationMeta } from '@/lib/api/pagination';
import type {
  DashboardSummaryResponse,
  OccupancyReportResponse,
  ParkingSessionResponse,
  ParkingSessionStatus,
  PaymentMethod,
  PaymentReportResponse,
  PaymentResponse,
  PaymentStatus,
  RevenueGroupBy,
  RevenueReportResponse,
  SessionReportResponse,
  VehicleResponse,
  VehicleType,
  WalletResponse,
  WalletTransactionResponse,
} from '../types';

export interface RevenueReportParams {
  from?: string;
  to?: string;
  groupBy?: RevenueGroupBy;
  lotId?: number;
  paymentMethod?: PaymentMethod;
}

export interface OccupancyReportParams {
  from?: string;
  to?: string;
  lotId?: number;
}

export interface PaymentReportParams {
  from?: string;
  to?: string;
  lotId?: number;
  method?: PaymentMethod;
  status?: PaymentStatus;
}

export interface SessionReportParams {
  from?: string;
  to?: string;
  lotId?: number;
  status?: ParkingSessionStatus;
  vehicleId?: number;
  vehicleType?: VehicleType;
}

export interface ListResult<T> extends PaginationMeta {
  items: T[];
}

function toListResult<T>(data: T[] | null | undefined, meta: PaginationMeta): ListResult<T> {
  return { items: data ?? [], ...meta };
}

export const dashboardService = {
  async getStaffSummary(): Promise<DashboardSummaryResponse> {
    const response = await apiClient.get<DashboardSummaryResponse>('/dashboard/summary');
    return response.data;
  },

  async getRevenueReport(params: RevenueReportParams = {}): Promise<RevenueReportResponse> {
    const response = await apiClient.get<RevenueReportResponse>('/reports/revenue', { params });
    return response.data;
  },

  async getOccupancyReport(params: OccupancyReportParams = {}): Promise<OccupancyReportResponse> {
    const response = await apiClient.get<OccupancyReportResponse>('/reports/occupancy', { params });
    return response.data;
  },

  async getPaymentReport(params: PaymentReportParams = {}): Promise<PaymentReportResponse> {
    const response = await apiClient.get<PaymentReportResponse>('/reports/payments', { params });
    return response.data;
  },

  async getSessionReport(params: SessionReportParams = {}): Promise<SessionReportResponse> {
    const response = await apiClient.get<SessionReportResponse>('/reports/sessions', { params });
    return response.data;
  },

  async getOwnerWallet(): Promise<WalletResponse> {
    const response = await apiClient.get<WalletResponse>('/wallet');
    return response.data;
  },

  async getActiveSessions(): Promise<ListResult<ParkingSessionResponse>> {
    const response = await apiClient.get<ParkingSessionResponse[]>('/sessions/active', {
      params: { page: 0, size: 10, sort: 'entryTime,DESC' },
    });
    return toListResult(response.data, readPaginationMeta(response));
  },

  async getVehicles(): Promise<ListResult<VehicleResponse>> {
    const response = await apiClient.get<VehicleResponse[]>('/vehicles', {
      params: { page: 0, size: 10, sort: 'vehicleId,ASC' },
    });
    return toListResult(response.data, readPaginationMeta(response));
  },

  async getPayments(): Promise<ListResult<PaymentResponse>> {
    const response = await apiClient.get<PaymentResponse[]>('/payments', {
      params: { page: 0, size: 10, sort: 'createdAt,DESC' },
    });
    return toListResult(response.data, readPaginationMeta(response));
  },

  async getWalletTransactions(): Promise<ListResult<WalletTransactionResponse>> {
    const response = await apiClient.get<WalletTransactionResponse[]>('/wallet/transactions', {
      params: { page: 0, size: 10, sort: 'createdAt,DESC' },
    });
    return toListResult(response.data, readPaginationMeta(response));
  },
};
