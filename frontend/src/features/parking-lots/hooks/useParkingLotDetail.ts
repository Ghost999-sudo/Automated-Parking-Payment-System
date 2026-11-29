import { useQuery } from '@tanstack/react-query';
import { parkingLotService } from '../services/parkingLotService';

export function useParkingLotDetail(lotId: number | null) {
  const enabled = lotId !== null;

  const detail = useQuery({
    queryKey: ['parking-lots', 'detail', lotId],
    queryFn: () => parkingLotService.getById(lotId as number),
    enabled,
  });

  const occupancy = useQuery({
    queryKey: ['parking-lots', 'occupancy', lotId],
    queryFn: () => parkingLotService.getOccupancy(lotId as number),
    enabled,
  });

  const activity = useQuery({
    queryKey: ['parking-lots', 'activity', lotId],
    queryFn: () => parkingLotService.getSessionReport({ lotId: lotId as number }),
    enabled,
  });

  const refetchAll = async () => {
    await Promise.all([detail.refetch(), occupancy.refetch(), activity.refetch()]);
  };

  return {
    detail,
    occupancy,
    activity,
    sessions: activity.data?.sessions ?? [],
    isFetching: detail.isFetching || occupancy.isFetching || activity.isFetching,
    refetchAll,
  };
}
