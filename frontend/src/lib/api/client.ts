import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { readAuthToken } from '@/lib/auth/storage';
import type { ApiErrorDetails, ApiErrorResponse, ApiResponse } from './types';

const DEFAULT_BASE_URL = '/api/v1';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? DEFAULT_BASE_URL;

export class ApiRequestError extends Error {
  readonly status: number;
  readonly errorCode?: string;
  readonly errors?: Record<string, string>;

  constructor(message: string, details: ApiErrorDetails) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = details.status;
    this.errorCode = details.errorCode;
    this.errors = details.errors;
    Object.setPrototypeOf(this, ApiRequestError.prototype);
  }
}

export interface ApiAuthEventHandlers {
  onUnauthorized?: () => void;
  onForbidden?: () => void;
}

let authEventHandlers: ApiAuthEventHandlers = {};

export function setApiAuthEventHandlers(handlers: ApiAuthEventHandlers): void {
  authEventHandlers = handlers;
}

function isApiResponse(value: unknown): value is ApiResponse<unknown> {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.success === 'boolean' &&
    typeof candidate.message === 'string' &&
    'data' in candidate &&
    typeof candidate.timestamp === 'string'
  );
}

function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as Record<string, unknown>;
  return (
    candidate.success === false &&
    typeof candidate.message === 'string' &&
    typeof candidate.timestamp === 'string'
  );
}

function toApiError(error: unknown): ApiRequestError {
  if (error instanceof ApiRequestError) return error;

  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;

    if (isApiErrorResponse(body)) {
      return new ApiRequestError(body.message, {
        status,
        errorCode: body.errorCode,
        errors: body.errors,
      });
    }

    if (status === 0) {
      return new ApiRequestError(
        'Unable to reach the server. Check your connection and try again.',
        {
          status,
          errorCode: 'NETWORK_ERROR',
        },
      );
    }

    return new ApiRequestError(error.message || 'The request could not be completed.', {
      status,
      errorCode: 'REQUEST_FAILED',
    });
  }

  return new ApiRequestError('An unexpected client error occurred.', {
    status: 0,
    errorCode: 'CLIENT_ERROR',
  });
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30_000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = readAuthToken();

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }

  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    if (isApiResponse(response.data)) {
      response.data = response.data.data;
    }

    return response;
  },
  (error: unknown) => {
    const apiError = toApiError(error);

    if (error instanceof AxiosError) {
      const status = error.response?.status;
      const requestUrl = error.config?.url ?? '';
      const isLoginRequest = requestUrl.includes('/auth/login');

      if (status === 401 && !isLoginRequest) {
        authEventHandlers.onUnauthorized?.();
      }

      if (status === 403) {
        authEventHandlers.onForbidden?.();
      }
    }

    return Promise.reject(apiError);
  },
);
