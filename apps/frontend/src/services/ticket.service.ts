import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  DEFAULT_PAGE_SIZE,
  type ChangeTicketStatusRequest,
  type CreateTicketRequestInput,
  type SortDirection,
  type TicketPageResponse,
  type TicketPriority,
  type TicketResponse,
  type TicketSortField,
  type TicketStatus,
  type UpdateTicketRequest,
} from '@support-desk/shared';
import { ApiError } from '@/shared/api/api-error';
import { activityKeys } from './activity.service';
import { request } from './api.service';
import { commentKeys } from './comment.service';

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
  detail: (ticketId: string) => [...ticketKeys.all, 'detail', ticketId] as const,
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

const ticketUrl = (ticketId: string) => `/tickets/${encodeURIComponent(ticketId)}`;

export function useTicket(ticketId: string) {
  return useQuery({
    queryKey: ticketKeys.detail(ticketId),
    queryFn: ({ signal }) => request<TicketResponse>({ url: ticketUrl(ticketId), signal }),
  });
}

/** Everything that may show this ticket is out of date after any attempt to change it. */
export function refreshTicketAndRelatedData(queryClient: QueryClient, ticketId: string) {
  return Promise.all(
    [ticketKeys.lists(), ticketKeys.detail(ticketId), activityKeys.ofTicket(ticketId)].map(
      (queryKey) => queryClient.invalidateQueries({ queryKey }),
    ),
  );
}

/** A change to one ticket that answers with the ticket as it is afterwards. */
function useTicketChange<Change>(
  ticketId: string,
  send: (change: Change) => Promise<TicketResponse>,
) {
  const queryClient = useQueryClient();
  const showTicket = (ticket: TicketResponse) =>
    queryClient.setQueryData(ticketKeys.detail(ticketId), ticket);

  return useMutation({
    mutationFn: send,
    onSuccess: showTicket,
    onError: (failure) => {
      // Somebody else was faster, and the refusal says how the ticket looks now.
      if (failure instanceof ApiError && failure.currentTicket) showTicket(failure.currentTicket);
    },
    onSettled: () => refreshTicketAndRelatedData(queryClient, ticketId),
  });
}

export function useCreateTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newTicket: CreateTicketRequestInput) =>
      request<TicketResponse>({ method: 'POST', url: '/tickets', data: newTicket }),
    onSuccess: (createdTicket) => {
      queryClient.setQueryData(ticketKeys.detail(createdTicket.id), createdTicket);
      return queryClient.invalidateQueries({ queryKey: ticketKeys.lists() });
    },
  });
}

export function useUpdateTicket(ticketId: string) {
  return useTicketChange(ticketId, (changedFields: UpdateTicketRequest) =>
    request<TicketResponse>({ method: 'PATCH', url: ticketUrl(ticketId), data: changedFields }),
  );
}

export function useChangeTicketStatus(ticketId: string) {
  return useTicketChange(ticketId, (statusChange: ChangeTicketStatusRequest) =>
    request<TicketResponse>({
      method: 'PATCH',
      url: `${ticketUrl(ticketId)}/status`,
      data: statusChange,
    }),
  );
}

export function useAssignTicket(ticketId: string) {
  return useTicketChange(ticketId, (assigneeId: string | null) =>
    request<TicketResponse>({
      method: 'PATCH',
      url: `${ticketUrl(ticketId)}/assignee`,
      data: { assigneeId },
    }),
  );
}

export function useDeleteTicket(ticketId: string) {
  const queryClient = useQueryClient();
  const deletion = useMutation({
    mutationFn: () => request<void>({ method: 'DELETE', url: ticketUrl(ticketId) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ticketKeys.lists() }),
    onError: () => refreshTicketAndRelatedData(queryClient, ticketId),
  });

  /** Call after leaving the ticket's page: while it is shown, it would ask for the data again. */
  const forgetDeletedTicket = () => {
    for (const queryKey of [
      ticketKeys.detail(ticketId),
      commentKeys.ofTicket(ticketId),
      activityKeys.ofTicket(ticketId),
    ]) {
      queryClient.removeQueries({ queryKey });
    }
  };

  return { ...deletion, forgetDeletedTicket };
}
