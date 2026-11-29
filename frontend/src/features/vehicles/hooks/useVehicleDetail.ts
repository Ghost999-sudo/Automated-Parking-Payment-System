import { useQuery } from '@tanstack/react-query';
import { vehicleService } from '../services/vehicleService';

export function useVehicleDetail(vehicleId: number | null) {
  const detail = useQuery({
    queryKey: ['vehicles', 'detail', vehicleId],
    queryFn: () => vehicleService.getById(vehicleId as number),
    enabled: vehicleId !== null,
  });

  const history = useQuery({
    queryKey: ['vehicles', 'detail', vehicleId, 'history'],
    queryFn: () =>
      vehicleService.getHistory(vehicleId as number, {
        page: 0,
        size: 10,
        sort: 'entryTime,DESC',
      }),
    enabled: vehicleId !== null,
  });

  const refetchAll = async () => {
    await Promise.all([detail.refetch(), history.refetch()]);
  };

  return {
    detail,
    history,
    sessions: history.data?.items ?? [],
    isFetching: detail.isFetching || history.isFetching,
    refetchAll,
  };
}
