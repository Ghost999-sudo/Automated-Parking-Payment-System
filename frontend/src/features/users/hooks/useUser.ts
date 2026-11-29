import { useQuery } from '@tanstack/react-query';
import { userService } from '../services/userService';

export function useUser(userId: number | null) {
  return useQuery({
    queryKey: ['users', 'detail', userId],
    queryFn: () => userService.getById(userId as number),
    enabled: userId !== null,
  });
}
