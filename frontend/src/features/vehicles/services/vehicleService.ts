import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type {
  OwnerOption,
  ParkingSessionResponse,
  VehicleHistoryParams,
  VehicleListParams,
  VehicleMutationValues,
  VehicleResponse,
} from '../types';

function listParams(params: VehicleListParams): Record<string, string | number> {
  const result: Record<string, string | number> = {
    page: params.page,
    size: params.size,
  };

  if (params.plateNumber) result.plateNumber = params.plateNumber;
  if (params.ownerId !== undefined) result.ownerId = params.ownerId;
  if (params.sort) result.sort = params.sort;

  return result;
}

function mutationBody(values: VehicleMutationValues) {
  return {
    plateNumber: values.plateNumber,
    vehicleType: values.vehicleType,
    make: values.make ?? null,
    model: values.model ?? null,
    ownerId: values.ownerId ?? null,
  };
}

export const vehicleService = {
  async list(params: VehicleListParams): Promise<PagedResult<VehicleResponse>> {
    const response = await apiClient.get<VehicleResponse[]>('/vehicles', {
      params: listParams(params),
    });
    return toPagedResult(response.data, response);
  },

  async getById(vehicleId: number): Promise<VehicleResponse> {
    const response = await apiClient.get<VehicleResponse>(`/vehicles/${vehicleId}`);
    return response.data;
  },

  async create(values: VehicleMutationValues): Promise<VehicleResponse> {
    const response = await apiClient.post<VehicleResponse>('/vehicles', mutationBody(values));
    return response.data;
  },

  async update(vehicleId: number, values: VehicleMutationValues): Promise<VehicleResponse> {
    const response = await apiClient.put<VehicleResponse>(
      `/vehicles/${vehicleId}`,
      mutationBody(values),
    );
    return response.data;
  },

  async getHistory(
    vehicleId: number,
    params: VehicleHistoryParams,
  ): Promise<PagedResult<ParkingSessionResponse>> {
    const response = await apiClient.get<ParkingSessionResponse[]>(
      `/vehicles/${vehicleId}/sessions`,
      {
        params: {
          page: params.page,
          size: params.size,
          sort: params.sort ?? 'entryTime,DESC',
        },
      },
    );
    return toPagedResult(response.data, response);
  },

  async getOwners(): Promise<PagedResult<OwnerOption>> {
    const response = await apiClient.get<OwnerOption[]>('/users', {
      params: { page: 0, size: 200, sort: 'userId,ASC' },
    });
    return toPagedResult(response.data, response);
  },
};
