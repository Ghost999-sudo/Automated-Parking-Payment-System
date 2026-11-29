import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../services/dashboardService';

export function useOwnerDashboard() {
  const wallet = useQuery({
    queryKey: ['dashboard', 'owner', 'wallet'],
    queryFn: dashboardService.getOwnerWallet,
  });

  const sessions = useQuery({
    queryKey: ['dashboard', 'owner', 'active-sessions'],
    queryFn: dashboardService.getActiveSessions,
  });

  const vehicles = useQuery({
    queryKey: ['dashboard', 'owner', 'vehicles'],
    queryFn: dashboardService.getVehicles,
  });

  const payments = useQuery({
    queryKey: ['dashboard', 'owner', 'payments'],
    queryFn: dashboardService.getPayments,
  });

  const transactions = useQuery({
    queryKey: ['dashboard', 'owner', 'wallet-transactions'],
    queryFn: dashboardService.getWalletTransactions,
  });

  const queries = [wallet, sessions, vehicles, payments, transactions];

  return {
    wallet,
    sessions,
    vehicles,
    payments,
    transactions,
    isLoading: queries.some((query) => query.isLoading),
    isFetching: queries.some((query) => query.isFetching),
    refetchAll: async () => {
      await Promise.all(queries.map((query) => query.refetch()));
    },
  };
}
