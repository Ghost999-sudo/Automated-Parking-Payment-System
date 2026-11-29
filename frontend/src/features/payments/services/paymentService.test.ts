import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { paymentService } from './paymentService';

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

describe('paymentService', () => {
  it('posts the exact M-Pesa contract with the idempotency header', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { paymentId: 5, paymentStatus: 'PENDING' }),
    );
    apiClient.defaults.adapter = adapter as never;

    await paymentService.initiateMpesa(
      { sessionId: 7, phoneNumber: '0712345678' },
      'checkout-7-key',
    );

    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: '/payments/mpesa', method: 'post' });
    expect(JSON.parse(config.data as string)).toEqual({
      sessionId: 7,
      phoneNumber: '0712345678',
    });
    expect((config.headers as AxiosHeaders).get('Idempotency-Key')).toBe('checkout-7-key');
  });

  it('posts the exact wallet and cash contracts', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { paymentId: 6, paymentStatus: 'SUCCESS' }),
    );
    apiClient.defaults.adapter = adapter as never;

    await paymentService.payWithWallet({ sessionId: 7, amount: 100 });
    await paymentService.recordCash({ sessionId: 8 });

    const walletConfig = adapter.mock.calls[0][0];
    const cashConfig = adapter.mock.calls[1][0];
    expect(walletConfig).toMatchObject({ url: '/payments/wallet', method: 'post' });
    expect(JSON.parse(walletConfig.data as string)).toEqual({ sessionId: 7, amount: 100 });
    expect(cashConfig).toMatchObject({ url: '/payments/cash', method: 'post' });
    expect(JSON.parse(cashConfig.data as string)).toEqual({ sessionId: 8 });
  });

  it('reads a payment by its exact backend path', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { paymentId: 9 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await paymentService.getById(9);

    expect(adapter.mock.calls[0][0]).toMatchObject({ url: '/payments/9', method: 'get' });
  });

  it('lists payment history with only backend-supported filters', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '2');
    headers.set('X-Page', '1');
    headers.set('X-Page-Size', '10');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await paymentService.list({
      sessionId: 7,
      status: 'PENDING',
      page: 1,
      size: 10,
      sort: 'amount,DESC',
    });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/payments',
      method: 'get',
      params: {
        sessionId: 7,
        status: 'PENDING',
        page: 1,
        size: 10,
        sort: 'amount,DESC',
      },
    });
    expect(result).toEqual({ items: [], total: 2, page: 1, pageSize: 10 });
  });

  it('lists payments with the supported session filter and pagination', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '3');
    headers.set('X-Page', '0');
    headers.set('X-Page-Size', '200');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await paymentService.listBySession({ sessionId: 7 });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/payments',
      method: 'get',
      params: { sessionId: 7, page: 0, size: 200, sort: 'createdAt,DESC' },
    });
    expect(result).toEqual({ items: [], total: 3, page: 0, pageSize: 200 });
  });
});
