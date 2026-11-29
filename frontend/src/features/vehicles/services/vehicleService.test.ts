import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { vehicleService } from './vehicleService';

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

describe('vehicleService', () => {
  it('searches and pages vehicles using only supported query parameters', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '21');
    headers.set('X-Page', '2');
    headers.set('X-Page-Size', '10');

    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await vehicleService.list({
      plateNumber: 'KAA',
      page: 2,
      size: 10,
      sort: 'vehicleId,ASC',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/vehicles',
      method: 'get',
      params: { plateNumber: 'KAA', page: 2, size: 10, sort: 'vehicleId,ASC' },
    });
    expect(adapter.mock.calls[0][0].params).not.toHaveProperty('vehicleType');
    expect(result).toEqual({ items: [], total: 21, page: 2, pageSize: 10 });
  });

  it('posts the exact create-vehicle contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { vehicleId: 1 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await vehicleService.create({
      plateNumber: 'KAA 123A',
      vehicleType: 'SEDAN',
      make: 'Toyota',
      model: 'Corolla',
      ownerId: null,
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/vehicles',
      method: 'post',
    });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({
      plateNumber: 'KAA 123A',
      vehicleType: 'SEDAN',
      make: 'Toyota',
      model: 'Corolla',
      ownerId: null,
    });
  });

  it('uses the full update contract for vehicle edits', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { vehicleId: 7 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await vehicleService.update(7, {
      plateNumber: 'KAA123B',
      vehicleType: 'SUV',
      make: null,
      model: null,
      ownerId: 9,
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/vehicles/7',
      method: 'put',
    });
    expect(JSON.parse(adapter.mock.calls[0][0].data as string)).toEqual({
      plateNumber: 'KAA123B',
      vehicleType: 'SUV',
      make: null,
      model: null,
      ownerId: 9,
    });
  });

  it('loads parking history from the vehicle sessions endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => response(config, []));
    apiClient.defaults.adapter = adapter as never;

    await vehicleService.getHistory(4, { page: 1, size: 5 });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/vehicles/4/sessions',
      method: 'get',
      params: { page: 1, size: 5, sort: 'entryTime,DESC' },
    });
  });

  it('loads owner choices from the admin-only users endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => response(config, []));
    apiClient.defaults.adapter = adapter as never;

    await vehicleService.getOwners();

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/users',
      method: 'get',
      params: { page: 0, size: 200, sort: 'userId,ASC' },
    });
  });
});
