import { useQuery } from '@tanstack/react-query';
import { USER_PAGE_SIZE, USER_SORT, userService } from '../services/userService';

export interface UserFilters {
  page: number;
}

export function useUsers(filters: UserFilters) {
  const users = useQuery({
    queryKey: ['users', 'list', filters.page],
    queryFn: () =>
      userService.list({
        page: filters.page,
        size: USER_PAGE_SIZE,
        sort: USER_SORT,
      }),
  });

  return { users, items: users.data?.items ?? [] };
}
