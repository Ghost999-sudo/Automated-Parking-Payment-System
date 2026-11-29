import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { sessionService } from '../services/sessionService';

export const ACTIVE_SESSION_PAGE_SIZE = 10;

export function useActiveSessions() {
  const [page, setPage] = useState(0);

  const list = useQuery({
    queryKey: ['sessions', 'active', page],
    queryFn: () =>
      sessionService.listActive({
        page,
        size: ACTIVE_SESSION_PAGE_SIZE,
        sort: 'entryTime,DESC',
      }),
    placeholderData: keepPreviousData,
  });

  return {
    list,
    sessions: list.data?.items ?? [],
    page,
    setPage,
    isFetching: list.isFetching,
    refetch: list.refetch,
  };
}
