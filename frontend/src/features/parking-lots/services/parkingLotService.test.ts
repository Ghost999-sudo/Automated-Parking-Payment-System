import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parkingLotService } from './parkingLotService';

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

describe('parkingLotService', () => {
  it('pages facilities with only supported query parameters', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '12');
    headers.set('X-Page', '1');
    headers.set('X-Page-Size', '10');

    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await parkingLotService.list({ page: 1, size: 10, sort: 'lotId,ASC' });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/parking-lots',
      method: 'get',
      params: { page: 1, size: 10, sort: 'lotId,ASC' },
    });
    expect(result).toEqual({ items: [], total: 12, page: 1, pageSize: 10 });
  });

  it('posts the exact create-facility contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { lotId: 3 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await parkingLotService.create({
      lotName: 'Main Lot',
      location: 'Westlands',
      totalCapacity: 40,
      status: 'ACTIVE',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/parking-lots',
      method: 'post',
    });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({
      lotName: 'Main Lot',
      location: 'Westlands',
      totalCapacity: 40,
      status: 'ACTIVE',
    });
  });

  it('changes status through the full update contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { lotId: 3 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await parkingLotService.update(3, {
      lotName: 'Main Lot',
      location: 'Westlands',
      totalCapacity: 40,
      status: 'INACTIVE',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/parking-lots/3',
      method: 'put',
    });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({
      lotName: 'Main Lot',
      location: 'Westlands',
      totalCapacity: 40,
      status: 'INACTIVE',
    });
  });

  it('loads capacity and occupancy from the real occupancy route', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { lotId: 3, occupiedSpaces: 4, availableSpaces: 36 }),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await parkingLotService.getOccupancy(3);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/parking-lots/3/occupancy',
      method: 'get',
    });
    expect(result).toEqual({ lotId: 3, occupiedSpaces: 4, availableSpaces: 36 });
  });

  it('filters associated activity with the backend lotId parameter', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { totalSessions: 2, sessions: [] }),
    );
    apiClient.defaults.adapter = adapter as never;

    await parkingLotService.getSessionReport({ lotId: 3 });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/reports/sessions',
      method: 'get',
      params: { lotId: 3 },
    });
  });
});
