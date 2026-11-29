import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { vehicleService } from '../services/vehicleService';

export function useVehicleOwners(enabled: boolean) {
  const owners = useQuery({
    queryKey: ['vehicles', 'owners'],
    queryFn: vehicleService.getOwners,
    enabled,
  });

  const ownerOptions = useMemo(
    () =>
      (owners.data?.items ?? []).filter(
        (owner) => owner.role === 'OWNER' && owner.status === 'ACTIVE',
      ),
    [owners.data],
  );

  return { owners, ownerOptions };
}
