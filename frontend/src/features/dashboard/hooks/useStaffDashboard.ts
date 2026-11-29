import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../services/dashboardService';
import type { RevenueGroupBy } from '../types';

export interface StaffDashboardFilters {
  from?: string;
  to?: string;
  groupBy: RevenueGroupBy;
  enabled?: boolean;
}

export function useStaffDashboard(filters: StaffDashboardFilters) {
  const enabled = filters.enabled ?? true;

  const summary = useQuery({
    queryKey: ['dashboard', 'staff', 'summary'],
    queryFn: dashboardService.getStaffSummary,
  });

  const revenue = useQuery({
    queryKey: ['dashboard', 'staff', 'revenue', filters.from, filters.to, filters.groupBy],
    queryFn: () =>
      dashboardService.getRevenueReport({
        from: filters.from,
        to: filters.to,
        groupBy: filters.groupBy,
      }),
    enabled,
  });

  const occupancy = useQuery({
    queryKey: ['dashboard', 'staff', 'occupancy', filters.from, filters.to],
    queryFn: () => dashboardService.getOccupancyReport({ from: filters.from, to: filters.to }),
    enabled,
  });

  const payments = useQuery({
    queryKey: ['dashboard', 'staff', 'payment-report'],
    queryFn: () => dashboardService.getPaymentReport(),
  });

  const queries = [summary, revenue, occupancy, payments];

  return {
    summary,
    revenue,
    occupancy,
    payments,
    isLoading: queries.some((query) => query.isLoading),
    isFetching: queries.some((query) => query.isFetching),
    refetchAll: async () => {
      await Promise.all(queries.map((query) => query.refetch()));
    },
  };
}
