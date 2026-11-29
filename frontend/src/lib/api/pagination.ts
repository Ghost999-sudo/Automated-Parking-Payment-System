import type { AxiosResponse } from 'axios';

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
}

export interface PagedResult<T> extends PaginationMeta {
  items: T[];
}

function readHeader(headers: AxiosResponse['headers'], name: string): unknown {
  const headerContainer = headers as {
    get?: (headerName: string) => unknown;
  };

  if (typeof headerContainer.get === 'function') {
    return headerContainer.get.call(headers, name);
  }

  return (headers as Record<string, unknown>)[name];
}

function readCount(headers: AxiosResponse['headers'], name: string): number {
  const value = Number(readHeader(headers, name));
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function readPaginationMeta(response: AxiosResponse<unknown>): PaginationMeta {
  return {
    total: readCount(response.headers, 'X-Total-Count'),
    page: readCount(response.headers, 'X-Page'),
    pageSize: readCount(response.headers, 'X-Page-Size'),
  };
}

export function toPagedResult<T>(
  data: T[] | null | undefined,
  response: AxiosResponse<unknown>,
): PagedResult<T> {
  return { items: data ?? [], ...readPaginationMeta(response) };
}
