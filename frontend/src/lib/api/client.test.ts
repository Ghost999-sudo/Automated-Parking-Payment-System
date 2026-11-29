import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError, apiClient, setApiAuthEventHandlers } from './client';

const originalAdapter = apiClient.defaults.adapter;

function response(
  config: InternalAxiosRequestConfig,
  data: unknown,
  status = 200,
  statusText = 'OK',
) {
  return {
    data,
    status,
    statusText,
    headers: new AxiosHeaders(),
    config,
  };
}

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  setApiAuthEventHandlers({});
  vi.restoreAllMocks();
});

describe('apiClient', () => {
  it('unwraps a successful ApiResponse envelope', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, {
        success: true,
        message: 'Login successful',
        data: { token: 'test-token' },
        timestamp: '2026-11-29T00:00:00Z',
      }),
    );
    apiClient.defaults.adapter = adapter as never;

    const result = await apiClient.get<{ token: string }>('/auth/login');

    expect(result.data).toEqual({ token: 'test-token' });
  });

  it('normalizes an error envelope into ApiRequestError', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError(
        'Request failed with status code 401',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        {
          data: {
            success: false,
            message: 'Invalid email or password',
            errorCode: 'INVALID_CREDENTIALS',
            timestamp: '2026-11-29T00:00:00Z',
          },
          status: 401,
          statusText: 'Unauthorized',
          headers: new AxiosHeaders(),
          config,
        },
      );
    });
    apiClient.defaults.adapter = adapter as never;

    await expect(apiClient.post('/auth/login', {})).rejects.toMatchObject({
      name: 'ApiRequestError',
      status: 401,
      errorCode: 'INVALID_CREDENTIALS',
      message: 'Invalid email or password',
    });
  });

  it('provides a network failure message when no response exists', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    });
    apiClient.defaults.adapter = adapter as never;

    await expect(apiClient.get('/auth/me')).rejects.toBeInstanceOf(ApiRequestError);
    await expect(apiClient.get('/auth/me')).rejects.toMatchObject({
      status: 0,
      errorCode: 'NETWORK_ERROR',
    });
  });

  it('notifies the auth handler for unauthorized responses but not failed logins', async () => {
    const onUnauthorized = vi.fn();
    setApiAuthEventHandlers({ onUnauthorized });

    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError(
        'Request failed with status code 401',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        {
          data: {
            success: false,
            message: 'Authentication is required',
            errorCode: 'UNAUTHORIZED',
            timestamp: '2026-11-29T00:00:00Z',
          },
          status: 401,
          statusText: 'Unauthorized',
          headers: new AxiosHeaders(),
          config,
        },
      );
    });
    apiClient.defaults.adapter = adapter as never;

    await expect(apiClient.get('/auth/me')).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();

    await expect(apiClient.post('/auth/login', {})).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('notifies the auth handler for forbidden responses', async () => {
    const onForbidden = vi.fn();
    setApiAuthEventHandlers({ onForbidden });

    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) => {
      throw new AxiosError(
        'Request failed with status code 403',
        'ERR_BAD_REQUEST',
        config,
        undefined,
        {
          data: {
            success: false,
            message: 'Access denied',
            errorCode: 'FORBIDDEN',
            timestamp: '2026-11-29T00:00:00Z',
          },
          status: 403,
          statusText: 'Forbidden',
          headers: new AxiosHeaders(),
          config,
        },
      );
    });
    apiClient.defaults.adapter = adapter as never;

    await expect(apiClient.get('/users')).rejects.toMatchObject({ status: 403 });
    expect(onForbidden).toHaveBeenCalledOnce();
  });
});
