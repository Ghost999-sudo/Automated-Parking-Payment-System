import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userService } from './userService';

const originalAdapter = apiClient.defaults.adapter;

function envelope<T>(data: T) {
  return { success: true, message: 'Success', data, timestamp: '2026-11-29T00:00:00Z' };
}

function response(config: InternalAxiosRequestConfig, data: unknown, headers = new AxiosHeaders()) {
  return { data: envelope(data), status: 200, statusText: 'OK', headers, config };
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

describe('userService', () => {
  it('lists users with backend pagination params', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '5');
    headers.set('X-Page', '1');
    headers.set('X-Page-Size', '10');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await userService.list({ page: 1, size: 10, sort: 'userId,ASC' });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/users',
      method: 'get',
      params: { page: 1, size: 10, sort: 'userId,ASC' },
    });
    expect(result).toEqual({ items: [], total: 5, page: 1, pageSize: 10 });
  });

  it('creates a user with the exact backend contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { userId: 1 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await userService.create({
      fullName: 'Admin User',
      email: 'admin@example.com',
      phone: '0700000000',
      password: 'password123',
      role: 'ADMIN',
    });

    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: '/users', method: 'post' });
    expect(JSON.parse(config.data as string)).toEqual({
      fullName: 'Admin User',
      email: 'admin@example.com',
      phone: '0700000000',
      password: 'password123',
      role: 'ADMIN',
    });
  });

  it('updates a user with the exact backend contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { userId: 2 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await userService.update(2, {
      fullName: 'Attendant User',
      email: 'attendant@example.com',
      role: 'ATTENDANT',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({ url: '/users/2', method: 'put' });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({
      fullName: 'Attendant User',
      email: 'attendant@example.com',
      role: 'ATTENDANT',
    });
  });

  it('changes user status through the dedicated backend endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { userId: 2, status: 'INACTIVE' }),
    );
    apiClient.defaults.adapter = adapter as never;

    await userService.changeStatus(2, { status: 'INACTIVE' });

    expect(adapter.mock.calls[0][0]).toMatchObject({ url: '/users/2/status', method: 'patch' });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({ status: 'INACTIVE' });
  });
});
