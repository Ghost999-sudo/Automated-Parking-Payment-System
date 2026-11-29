import { ApiRequestError } from './client';

export function toApiError(error: unknown): ApiRequestError {
  return error instanceof ApiRequestError
    ? error
    : new ApiRequestError('The request could not be completed.', { status: 0 });
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  const apiError = toApiError(error);
  return apiError.message || fallback;
}

export function apiErrorFields(error: unknown): Record<string, string> {
  return toApiError(error).errors ?? {};
}

export function isApiError(error: unknown, errorCode: string): boolean {
  return toApiError(error).errorCode === errorCode;
}
