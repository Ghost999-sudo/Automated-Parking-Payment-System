import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type {
  OccupancyResponse,
  ParkingLotListParams,
  ParkingLotMutationValues,
  ParkingLotResponse,
  SessionReportParams,
  SessionReportResponse,
} from '../types';

function mutationBody(values: ParkingLotMutationValues) {
  return {
    lotName: values.lotName,
    location: values.location,
    totalCapacity: values.totalCapacity,
    status: values.status,
  };
}

export const parkingLotService = {
  async list(params: ParkingLotListParams): Promise<PagedResult<ParkingLotResponse>> {
    const response = await apiClient.get<ParkingLotResponse[]>('/parking-lots', {
      params: {
        page: params.page,
        size: params.size,
        sort: params.sort ?? 'lotId,ASC',
      },
    });
    return toPagedResult(response.data, response);
  },

  async getById(lotId: number): Promise<ParkingLotResponse> {
    const response = await apiClient.get<ParkingLotResponse>(`/parking-lots/${lotId}`);
    return response.data;
  },

  async create(values: ParkingLotMutationValues): Promise<ParkingLotResponse> {
    const response = await apiClient.post<ParkingLotResponse>(
      '/parking-lots',
      mutationBody(values),
    );
    return response.data;
  },

  async update(lotId: number, values: ParkingLotMutationValues): Promise<ParkingLotResponse> {
    const response = await apiClient.put<ParkingLotResponse>(
      `/parking-lots/${lotId}`,
      mutationBody(values),
    );
    return response.data;
  },

  async getOccupancy(lotId: number): Promise<OccupancyResponse> {
    const response = await apiClient.get<OccupancyResponse>(`/parking-lots/${lotId}/occupancy`);
    return response.data;
  },

  async getSessionReport(params: SessionReportParams): Promise<SessionReportResponse> {
    const response = await apiClient.get<SessionReportResponse>('/reports/sessions', {
      params: { lotId: params.lotId },
    });
    return response.data;
  },
};
