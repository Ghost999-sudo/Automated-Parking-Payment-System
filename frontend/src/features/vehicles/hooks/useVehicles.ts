import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';
import { useEffect, useMemo, useState } from 'react';
import { vehicleService } from '../services/vehicleService';
import type { VehicleType } from '../types';
import { useVehicleOwners } from './useVehicleOwners';

export const VEHICLE_PAGE_SIZE = 10;

export function useVehicles(canListOwners: boolean) {
  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter] = useState<VehicleType | ''>('');
  const [page, setPage] = useState(0);
  const plateNumber = useDebouncedValue(searchInput.trim(), 300);

  useEffect(() => {
    setPage(0);
  }, [plateNumber]);

  const list = useQuery({
    queryKey: ['vehicles', 'list', plateNumber, page],
    queryFn: () =>
      vehicleService.list({
        plateNumber: plateNumber || undefined,
        page,
        size: VEHICLE_PAGE_SIZE,
        sort: 'vehicleId,ASC',
      }),
    placeholderData: keepPreviousData,
  });

  const { owners, ownerOptions } = useVehicleOwners(canListOwners);

  const items = useMemo(() => {
    const all = list.data?.items ?? [];
    return typeFilter ? all.filter((vehicle) => vehicle.vehicleType === typeFilter) : all;
  }, [list.data, typeFilter]);

  const refetchAll = async () => {
    await Promise.all([list.refetch(), ...(canListOwners ? [owners.refetch()] : [])]);
  };

  return {
    list,
    items,
    owners,
    ownerOptions,
    searchInput,
    setSearchInput,
    typeFilter,
    setTypeFilter,
    page,
    setPage,
    isFetching: list.isFetching || (canListOwners && owners.isFetching),
    refetchAll,
  };
}
