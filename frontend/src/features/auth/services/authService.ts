import { apiClient } from '@/lib/api/client';
import type { AuthUser, LoginCredentials, LoginResult } from '../types';

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    const response = await apiClient.post<LoginResult>('/auth/login', credentials);
    return response.data;
  },

  async getCurrentUser(): Promise<AuthUser> {
    const response = await apiClient.get<AuthUser>('/auth/me');
    return response.data;
  },

  async logout(): Promise<void> {
    await apiClient.post<void>('/auth/logout');
  },
};
