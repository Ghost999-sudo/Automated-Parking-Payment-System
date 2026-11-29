import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type {
  ActiveSessionListParams,
  CheckInRequestValues,
  CheckInResponse,
  ParkingSessionResponse,
} from '../types';

export const sessionService = {
  async listActive(params: ActiveSessionListParams): Promise<PagedResult<ParkingSessionResponse>> {
    const response = await apiClient.get<ParkingSessionResponse[]>('/sessions/active', {
      params: {
        page: params.page,
        size: params.size,
        sort: params.sort ?? 'entryTime,DESC',
      },
    });
    return toPagedResult(response.data, response);
  },

  async getById(sessionId: number): Promise<ParkingSessionResponse> {
    const response = await apiClient.get<ParkingSessionResponse>(`/sessions/${sessionId}`);
    return response.data;
  },

  async checkIn(values: CheckInRequestValues): Promise<CheckInResponse> {
    const response = await apiClient.post<CheckInResponse>('/sessions/check-in', {
      vehicleId: values.vehicleId,
      lotId: values.lotId,
    });
    return response.data;
  },
};
