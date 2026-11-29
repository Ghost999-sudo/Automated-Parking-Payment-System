import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';
import { vehicleService } from '@/features/vehicles/services/vehicleService';
import { useEffect, useState } from 'react';

export const CHECK_IN_VEHICLE_PAGE_SIZE = 10;

export function useCheckInVehicleSearch() {
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);
  const plateNumber = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(0);
  }, [plateNumber]);

  const list = useQuery({
    queryKey: ['vehicles', 'check-in', plateNumber, page],
    queryFn: () =>
      vehicleService.list({
        plateNumber: plateNumber || undefined,
        page,
        size: CHECK_IN_VEHICLE_PAGE_SIZE,
        sort: 'vehicleId,ASC',
      }),
    placeholderData: keepPreviousData,
  });

  return {
    list,
    vehicles: list.data?.items ?? [],
    searchInput,
    setSearchInput,
    page,
    setPage,
    refetch: list.refetch,
  };
}
