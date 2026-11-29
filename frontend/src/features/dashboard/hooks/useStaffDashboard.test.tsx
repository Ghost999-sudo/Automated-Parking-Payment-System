import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dashboardService } from '../services/dashboardService';
import type {
  DashboardSummaryResponse,
  OccupancyReportResponse,
  PaymentReportResponse,
  RevenueReportResponse,
} from '../types';
import { useStaffDashboard } from './useStaffDashboard';

vi.mock('../services/dashboardService', () => ({
  dashboardService: {
    getStaffSummary: vi.fn(),
    getRevenueReport: vi.fn(),
    getOccupancyReport: vi.fn(),
    getPaymentReport: vi.fn(),
  },
}));

const mockedService = vi.mocked(dashboardService);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.resetAllMocks();
  queryClient.clear();
  mockedService.getStaffSummary.mockResolvedValue({} as DashboardSummaryResponse);
  mockedService.getRevenueReport.mockResolvedValue({} as RevenueReportResponse);
  mockedService.getOccupancyReport.mockResolvedValue({} as OccupancyReportResponse);
  mockedService.getPaymentReport.mockResolvedValue({} as PaymentReportResponse);
});

describe('useStaffDashboard', () => {
  it('passes converted date filters to the real report endpoints', async () => {
    const filters = {
      from: '2026-11-01T00:00:00+03:00',
      to: '2026-11-29T23:59:59+03:00',
      groupBy: 'MONTH' as const,
    };

    const { result } = renderHook(() => useStaffDashboard(filters), { wrapper });

    await waitFor(() => {
      expect(mockedService.getRevenueReport).toHaveBeenCalledWith(filters);
      expect(mockedService.getOccupancyReport).toHaveBeenCalledWith({
        from: filters.from,
        to: filters.to,
      });
    });
    await waitFor(() => expect(result.current.summary.isSuccess).toBe(true));
  });

  it('pauses only the report queries when the date range is invalid', async () => {
    renderHook(() => useStaffDashboard({ groupBy: 'DAY', enabled: false }), { wrapper });

    await waitFor(() => expect(mockedService.getStaffSummary).toHaveBeenCalledOnce());
    expect(mockedService.getPaymentReport).toHaveBeenCalledOnce();
    expect(mockedService.getRevenueReport).not.toHaveBeenCalled();
    expect(mockedService.getOccupancyReport).not.toHaveBeenCalled();
  });
});
