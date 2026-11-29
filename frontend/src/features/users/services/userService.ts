import { apiClient } from '@/lib/api/client';
import { toPagedResult, type PagedResult } from '@/lib/api/pagination';
import type {
  CreateUserRequest,
  UpdateUserRequest,
  UserResponse,
  UserStatusRequest,
} from '../types';

export interface UserListParams {
  page?: number;
  size?: number;
  sort?: string;
}

export const USER_PAGE_SIZE = 10;
export const USER_SORT = 'userId,ASC';

export const userService = {
  async list(params: UserListParams = {}): Promise<PagedResult<UserResponse>> {
    const response = await apiClient.get<UserResponse[]>('/users', {
      params: {
        page: params.page ?? 0,
        size: params.size ?? USER_PAGE_SIZE,
        sort: params.sort ?? USER_SORT,
      },
    });
    return toPagedResult(response.data, response);
  },

  async getById(userId: number): Promise<UserResponse> {
    const response = await apiClient.get<UserResponse>(`/users/${userId}`);
    return response.data;
  },

  async create(values: CreateUserRequest): Promise<UserResponse> {
    const response = await apiClient.post<UserResponse>('/users', values);
    return response.data;
  },

  async update(userId: number, values: UpdateUserRequest): Promise<UserResponse> {
    const response = await apiClient.put<UserResponse>(`/users/${userId}`, values);
    return response.data;
  },

  async changeStatus(userId: number, values: UserStatusRequest): Promise<UserResponse> {
    const response = await apiClient.patch<UserResponse>(`/users/${userId}/status`, values);
    return response.data;
  },
};
