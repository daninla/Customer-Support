import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  DEFAULT_PAGE_SIZE,
  type SortDirection,
  type TicketPageResponse,
  type TicketPriority,
  type TicketSortField,
  type TicketStatus,
} from '@support-desk/shared';
import { request } from './api.service';

export interface TicketListFilters {
  status: TicketStatus[];
  priority?: TicketPriority | undefined;
  /** An agent's id, or `unassigned`. */
  assigneeId?: string | undefined;
  search: string;
  sortBy: TicketSortField;
  sortDirection: SortDirection;
  page: number;
}

export const ticketKeys = {
  all: ['tickets'] as const,
  lists: () => [...ticketKeys.all, 'list'] as const,
  list: (filters: TicketListFilters) => [...ticketKeys.lists(), filters] as const,
};

function toQueryParameters({ status, search, ...otherFilters }: TicketListFilters) {
  return {
    ...otherFilters,
    status: status.length > 0 ? status.join(',') : undefined,
    search: search.trim() || undefined,
    pageSize: DEFAULT_PAGE_SIZE,
  };
}

export function useTickets(filters: TicketListFilters) {
  return useQuery({
    queryKey: ticketKeys.list(filters),
    queryFn: ({ signal }) =>
      request<TicketPageResponse>({
        url: '/tickets',
        params: toQueryParameters(filters),
        signal,
      }),
    placeholderData: keepPreviousData,
  });
}
