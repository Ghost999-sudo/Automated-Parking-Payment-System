import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkoutService } from './checkoutService';

const originalAdapter = apiClient.defaults.adapter;

function envelope<T>(data: T) {
  return {
    success: true,
    message: 'Success',
    data,
    timestamp: '2026-11-29T00:00:00Z',
  };
}

function response(config: InternalAxiosRequestConfig, data: unknown) {
  return {
    data: envelope(data),
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config,
  };
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
});

describe('checkoutService', () => {
  it('reads the session through the exact backend path', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { sessionId: 7 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await checkoutService.getSession(7);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/7',
      method: 'get',
    });
  });

  it('uses the read-only estimate endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { sessionId: 7, quotedFee: 250 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await checkoutService.estimate(7);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/7/estimate',
      method: 'get',
    });
  });

  it('uses the mutating staff checkout-quote endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { sessionId: 7, quotedFee: 250 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await checkoutService.quote(7);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/7/checkout-quote',
      method: 'post',
    });
  });

  it('completes through the exact backend path', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { sessionId: 7, status: 'COMPLETED' }),
    );
    apiClient.defaults.adapter = adapter as never;

    await checkoutService.complete(7);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/sessions/7/complete',
      method: 'post',
    });
  });

  it('reads outstanding amounts from the staff payment report', async () => {
    const outstanding = { sessionId: 7, outstandingAmount: 100 };
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, {
        totalAttempts: 1,
        successfulAmount: 150,
        payments: [],
        outstanding: [{ sessionId: 8, outstandingAmount: 50 }, outstanding],
      }),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await checkoutService.getOutstanding(7);

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/reports/payments',
      method: 'get',
    });
    expect(result).toEqual(outstanding);
  });
});
