import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '@/lib/api/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ticketService } from './ticketService';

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

describe('ticketService', () => {
  it('generates a ticket using the exact session body contract', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { sessionId: 3, eventType: 'GENERATED' }),
    );
    apiClient.defaults.adapter = adapter as never;

    await ticketService.generate(3);

    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: '/tickets/generate', method: 'post' });
    expect(JSON.parse(config.data as string)).toEqual({ sessionId: 3 });
  });

  it('validates a ticket through the JSON body endpoint', async () => {
    const adapter = vi.fn(async (config: InternalAxiosRequestConfig) =>
      response(config, { valid: true, sessionId: 3 }),
    );
    apiClient.defaults.adapter = adapter as never;

    await ticketService.validate({ token: '  ticket-token  ' });

    const config = adapter.mock.calls[0][0];
    expect(config).toMatchObject({ url: '/tickets/validate', method: 'post' });
    expect(JSON.parse(config.data as string)).toEqual({ token: 'ticket-token' });
    expect((config.headers as AxiosHeaders).has('X-Ticket-Token')).toBe(false);
  });
});
