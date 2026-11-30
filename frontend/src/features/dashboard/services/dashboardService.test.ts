import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { dashboardService } from './dashboardService';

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

describe('dashboardService', () => {
  it('loads the staff summary from the backend report route', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { totalVehicles: 1 }),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await dashboardService.getStaffSummary();

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/dashboard/summary',
      method: 'get',
    });
    expect(result).toEqual({ totalVehicles: 1 });
  });

  it('sends only supported revenue report filters', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { buckets: [] }),
    );
    apiClient.defaults.adapter = adapter as never;

    await dashboardService.getRevenueReport({
      from: '2026-11-01T00:00:00+03:00',
      to: '2026-11-29T23:59:59+03:00',
      groupBy: 'MONTH',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/reports/revenue',
      method: 'get',
      params: {
        from: '2026-11-01T00:00:00+03:00',
        to: '2026-11-29T23:59:59+03:00',
        groupBy: 'MONTH',
      },
    });
  });

  it('uses the backend method parameter name for payment reports', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { payments: [] }),
    );
    apiClient.defaults.adapter = adapter as never;

    await dashboardService.getPaymentReport({ method: 'WALLET', status: 'SUCCESS' });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/reports/payments',
      params: { method: 'WALLET', status: 'SUCCESS' },
    });
  });

  it('requests session reports with only supported filters', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { totalSessions: 0, sessions: [] }),
    );
    apiClient.defaults.adapter = adapter as never;

    await dashboardService.getSessionReport({
      from: '2026-11-01T00:00:00+03:00',
      to: '2026-11-29T23:59:59+03:00',
      lotId: 2,
      status: 'COMPLETED',
      vehicleId: 3,
      vehicleType: 'SUV',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/reports/sessions',
      method: 'get',
      params: {
        from: '2026-11-01T00:00:00+03:00',
        to: '2026-11-29T23:59:59+03:00',
        lotId: 2,
        status: 'COMPLETED',
        vehicleId: 3,
        vehicleType: 'SUV',
      },
    });
  });

  it('requests occupancy reports with date and lot filters', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { lots: [] }),
    );
    apiClient.defaults.adapter = adapter as never;

    await dashboardService.getOccupancyReport({
      from: '2026-11-01T00:00:00+03:00',
      lotId: 2,
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/reports/occupancy',
      params: { from: '2026-11-01T00:00:00+03:00', lotId: 2 },
    });
  });

  it('reads pagination headers for owner list endpoints', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '37');
    headers.set('X-Page', '0');
    headers.set('X-Page-Size', '10');

    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await dashboardService.getActiveSessions();

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/active',
      params: { page: 0, size: 10, sort: 'entryTime,DESC' },
    });
    expect(result).toEqual({ items: [], total: 37, page: 0, pageSize: 10 });
  });

  it('uses the real owner wallet and history routes', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, config.url === '/wallet' ? { balance: 10 } : []),
    );
    apiClient.defaults.adapter = adapter as never;

    const wallet = await dashboardService.getOwnerWallet();
    await dashboardService.getWalletTransactions();

    expect(wallet).toEqual({ balance: 10 });
    expect(adapter.mock.calls.map(([config]) => config.url)).toEqual([
      '/wallet',
      '/wallet/transactions',
    ]);
    expect(adapter.mock.calls[1][0]).toMatchObject({
      params: { page: 0, size: 10, sort: 'createdAt,DESC' },
    });
  });
});
