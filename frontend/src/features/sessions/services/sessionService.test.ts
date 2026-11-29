import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sessionService } from './sessionService';

const originalAdapter = apiClient.defaults.adapter;

function envelope<T>(data: T) {
  return {
    success: true,
    message: 'Success',
    data,
    timestamp: '2026-11-29T00:00:00Z',
  };
}

function response(config: InternalAxiosRequestConfig, data: unknown, headers = new AxiosHeaders()) {
  return {
    data: envelope(data),
    status: 200,
    statusText: 'OK',
    headers,
    config,
  };
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

describe('sessionService', () => {
  it('loads active sessions with only supported pagination parameters', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '12');
    headers.set('X-Page', '1');
    headers.set('X-Page-Size', '10');

    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await sessionService.listActive({ page: 1, size: 10 });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/active',
      method: 'get',
      params: { page: 1, size: 10, sort: 'entryTime,DESC' },
    });
    expect(result).toEqual({ items: [], total: 12, page: 1, pageSize: 10 });
  });

  it('reads a session by its exact backend path', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { sessionId: 8 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await sessionService.getById(8);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/8',
      method: 'get',
    });
  });

  it('posts the exact check-in contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { session: { sessionId: 9 } }),
    );
    apiClient.defaults.adapter = adapter as never;

    await sessionService.checkIn({ vehicleId: 4, lotId: 2 });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/check-in',
      method: 'post',
    });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({
      vehicleId: 4,
      lotId: 2,
    });
  });
});
