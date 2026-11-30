import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { parkingLotService } from '../services/parkingLotService';
import type { OccupancyResponse } from '../types';

export const PARKING_LOT_PAGE_SIZE = 10;

export function useParkingLots() {
  const [page, setPage] = useState(0);

  const list = useQuery({
    queryKey: ['parking-lots', 'list', page],
    queryFn: () =>
      parkingLotService.list({
        page,
        size: PARKING_LOT_PAGE_SIZE,
        sort: 'lotId,ASC',
      }),
    placeholderData: keepPreviousData,
  });

  const lots = useMemo(() => list.data?.items ?? [], [list.data?.items]);

  const occupancy = useQueries({
    queries: lots.map((lot) => ({
      queryKey: ['parking-lots', 'occupancy', lot.lotId],
      queryFn: () => parkingLotService.getOccupancy(lot.lotId),
    })),
  });

  const occupancyByLot = useMemo(() => {
    const result = new Map<number, OccupancyResponse>();
    for (const entry of occupancy) {
      if (entry.data) result.set(entry.data.lotId, entry.data);
    }
    return result;
  }, [occupancy]);

  const occupancyQueryByLot = useMemo(() => {
    const result = new Map<number, (typeof occupancy)[number]>();
    lots.forEach((lot, index) => {
      result.set(lot.lotId, occupancy[index]);
    });
    return result;
  }, [lots, occupancy]);

  const refetchAll = async () => {
    await Promise.all([list.refetch(), ...occupancy.map((entry) => entry.refetch())]);
  };

  return {
    list,
    lots,
    occupancyByLot,
    occupancyQueries: occupancy,
    occupancyQueryByLot,
    isFetching: list.isFetching || occupancy.some((entry) => entry.isFetching),
    refetchAll,
    page,
    setPage,
  };
}
