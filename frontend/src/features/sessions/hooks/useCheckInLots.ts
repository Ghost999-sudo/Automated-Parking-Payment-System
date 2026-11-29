import { useQuery } from '@tanstack/react-query';
import { parkingLotService } from '@/features/parking-lots/services/parkingLotService';

export function useCheckInLots(selectedLotId: number | null) {
  const list = useQuery({
    queryKey: ['parking-lots', 'check-in-options'],
    queryFn: () => parkingLotService.list({ page: 0, size: 200, sort: 'lotId,ASC' }),
  });

  const lots = list.data?.items ?? [];
  const activeLots = lots.filter((lot) => lot.status === 'ACTIVE');
  const selectedLot = activeLots.find((lot) => lot.lotId === selectedLotId) ?? null;

  const occupancy = useQuery({
    queryKey: ['parking-lots', 'occupancy', selectedLotId],
    queryFn: () => parkingLotService.getOccupancy(selectedLotId as number),
    enabled: selectedLotId !== null,
  });

  return {
    list,
    lots,
    activeLots,
    selectedLot,
    occupancy,
    refetch: list.refetch,
  };
}
