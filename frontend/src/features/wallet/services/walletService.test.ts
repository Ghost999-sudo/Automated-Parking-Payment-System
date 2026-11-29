import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { walletService } from './walletService';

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

describe('walletService', () => {
  it('reads the owner wallet through the exact backend path', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { walletId: 3, balance: 100 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await walletService.getWallet();

    expect(adapter.mock.calls[0][0]).toMatchObject({ url: '/wallet', method: 'get' });
  });

  it('pages wallet transactions with only supported parameters', async () => {
    const headers = new AxiosHeaders();
    headers.set('X-Total-Count', '4');
    headers.set('X-Page', '1');
    headers.set('X-Page-Size', '10');
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, [], headers),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await walletService.getTransactions({ page: 1, size: 10, sort: 'amount,ASC' });

    expect(adapter.mock.calls[0][0]).toMatchObject({
      url: '/wallet/transactions',
      method: 'get',
      params: { page: 1, size: 10, sort: 'amount,ASC' },
    });
    expect(result).toEqual({ items: [], total: 4, page: 1, pageSize: 10 });
  });

  it('posts the exact deposit contract without an idempotency header', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { checkoutRequestId: 'checkout-1', status: '0' }),
    );
    apiClient.defaults.adapter = adapter as never;

    await walletService.deposit({ amount: 1000, phoneNumber: '0712345678' });

    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: '/wallet/deposit', method: 'post' });
    expect(JSON.parse(config.data as string)).toEqual({
      amount: 1000,
      phoneNumber: '0712345678',
    });
    const headers = config.headers as AxiosHeaders;
    expect(headers.get('Idempotency-Key')).toBeUndefined();
  });
});
