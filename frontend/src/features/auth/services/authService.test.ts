import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../types';
import { authService } from './authService';

const originalAdapter = apiClient.defaults.adapter;

const user: AuthUser = {
  userId: 1,
  fullName: 'Admin User',
  email: 'admin@test.local',
  phone: null,
  role: 'ADMIN',
  status: 'ACTIVE',
  createdAt: '2026-11-29T00:00:00Z',
  updatedAt: '2026-11-29T00:00:00Z',
};

function envelope<T>(data: T) {
  return {
    success: true,
    message: 'Success',
    data,
    timestamp: '2026-11-29T00:00:00Z',
  };
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

describe('authService', () => {
  it('posts the exact login contract and unwraps the response', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      data: envelope({
        token: 'jwt-token',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        user,
      }),
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    }));
    apiClient.defaults.adapter = adapter as never;

    const result = await authService.login({ email: 'admin@test.local', password: 'secret' });

    expect(adapter).toHaveBeenCalledOnce();
    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/auth/login',
      method: 'post',
      data: JSON.stringify({ email: 'admin@test.local', password: 'secret' }),
    });
    expect(result).toMatchObject({ token: 'jwt-token', tokenType: 'Bearer', user });
  });

  it('loads the current database-backed user', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      data: envelope(user),
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    }));
    apiClient.defaults.adapter = adapter as never;

    await expect(authService.getCurrentUser()).resolves.toEqual(user);
    expect(adapter.mock.calls[0][0]).toMatchObject({ url: '/auth/me', method: 'get' });
  });

  it('calls the real logout endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => ({
      data: envelope(null),
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    }));
    apiClient.defaults.adapter = adapter as never;

    await authService.logout();

    expect(adapter.mock.calls[0][0]).toMatchObject({ url: '/auth/logout', method: 'post' });
  });
});
