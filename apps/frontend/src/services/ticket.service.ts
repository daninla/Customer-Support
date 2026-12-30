import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import {
  DEFAULT_PAGE_SIZE,
  type ChangeTicketStatusRequest,
  type CreateTicketRequestInput,
  type SortDirection,
  type TicketListItemResponse,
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
import { statsKeys } from './stats.service';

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

/** Every column of the board has its own status and pages. */
export type BoardFilters = Omit<TicketListFilters, 'status' | 'page'>;

export const ticketKeys = {
  all: ['tickets'] as const,
  lists: () => [...ticketKeys.all, 'list'] as const,
  list: (filters: TicketListFilters) => [...ticketKeys.lists(), filters] as const,
  // Under `lists`, so that whatever refreshes the lists refreshes the board too.
  boardColumn: (status: TicketStatus) => [...ticketKeys.lists(), 'board', status] as const,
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

export function useTicket(ticketId: string, { shouldAlwaysReadAgain = false } = {}) {
  // Otherwise a ticket read a moment ago is taken from the cache without asking the server.
  const whenToReadAgain = shouldAlwaysReadAgain ? 'always' : true;

  return useQuery({
    refetchOnMount: whenToReadAgain,
    refetchOnWindowFocus: whenToReadAgain,
    queryKey: ticketKeys.detail(ticketId),
    queryFn: ({ signal }) => request<TicketResponse>({ url: ticketUrl(ticketId), signal }),
  });
}

/** Everything that may show this ticket is out of date after any attempt to change it. */
export function refreshTicketAndRelatedData(queryClient: QueryClient, ticketId: string) {
  return Promise.all(
    [
      ticketKeys.lists(),
      ticketKeys.detail(ticketId),
      activityKeys.ofTicket(ticketId),
      statsKeys.all,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}

/** Creating or deleting a ticket changes which tickets exist, so lists and counts with them. */
function refreshListsAndStatistics(queryClient: QueryClient) {
  return Promise.all(
    [ticketKeys.lists(), statsKeys.all].map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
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
      return refreshListsAndStatistics(queryClient);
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
    onSuccess: () => refreshListsAndStatistics(queryClient),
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

export function useBoardColumn(status: TicketStatus, listFilters: BoardFilters) {
  // Picked one by one: the table's page and status filter must not become part of the key.
  const { priority, assigneeId, search, sortBy, sortDirection } = listFilters;
  const filters = { priority, assigneeId, search, sortBy, sortDirection };

  return useInfiniteQuery({
    queryKey: [...ticketKeys.boardColumn(status), filters],
    queryFn: ({ pageParam, signal }) =>
      request<TicketPageResponse>({
        url: '/tickets',
        params: toQueryParameters({ ...filters, status: [status], page: pageParam }),
        signal,
      }),
    initialPageParam: 1,
    getNextPageParam: ({ page, totalPages }) => (page < totalPages ? page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

type BoardColumnPages = InfiniteData<TicketPageResponse, number>;

function changeBoardColumn(
  queryClient: QueryClient,
  status: TicketStatus,
  change: (pages: TicketPageResponse[]) => TicketPageResponse[],
  { isOnScreenOnly = false } = {},
) {
  queryClient.setQueriesData<BoardColumnPages>(
    { queryKey: ticketKeys.boardColumn(status), type: isOnScreenOnly ? 'active' : 'all' },
    (column) => column && { ...column, pages: change(column.pages) },
  );
}

function removeFromColumn(queryClient: QueryClient, status: TicketStatus, ticketId: string) {
  changeBoardColumn(queryClient, status, (pages) => {
    const isInColumn = pages.some((page) => page.items.some((ticket) => ticket.id === ticketId));
    if (!isInColumn) return pages;
    return pages.map((page) => ({
      ...page,
      items: page.items.filter((ticket) => ticket.id !== ticketId),
      totalItems: page.totalItems - 1,
    }));
  });
}

function addToTopOfColumn(queryClient: QueryClient, ticket: TicketListItemResponse) {
  changeBoardColumn(
    queryClient,
    ticket.status,
    (pages) =>
      pages.map((page, pageIndex) => ({
        ...page,
        items: pageIndex === 0 ? [ticket, ...page.items] : page.items,
        totalItems: page.totalItems + 1,
      })),
    // Columns cached for other filters may not match the ticket; they are reloaded instead.
    { isOnScreenOnly: true },
  );
}

export interface TicketMove {
  ticket: TicketListItemResponse;
  newStatus: TicketStatus;
}

const MOVE_TICKET_MUTATION_KEY = ['move-ticket'];

/** A status change on the board: the card moves at once and comes back if the change fails. */
export function useMoveTicket() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: MOVE_TICKET_MUTATION_KEY,
    mutationFn: ({ ticket, newStatus }: TicketMove) =>
      request<TicketResponse>({
        method: 'PATCH',
        url: `${ticketUrl(ticket.id)}/status`,
        data: { status: newStatus, expectedCurrentStatus: ticket.status },
      }),
    onMutate: async ({ ticket, newStatus }) => {
      // An answer that is already on its way would put the card back where it was.
      await Promise.all(
        [ticket.status, newStatus].map((status) =>
          queryClient.cancelQueries({ queryKey: ticketKeys.boardColumn(status) }),
        ),
      );
      removeFromColumn(queryClient, ticket.status, ticket.id);
      // What may follow the new status is for the server to say.
      addToTopOfColumn(queryClient, { ...ticket, status: newStatus, allowedNextStatuses: [] });
    },
    onSuccess: (movedTicket) => {
      removeFromColumn(queryClient, movedTicket.status, movedTicket.id);
      addToTopOfColumn(queryClient, movedTicket);
      queryClient.setQueryData(ticketKeys.detail(movedTicket.id), movedTicket);
    },
    // Only this card goes back: another card may be on its way at the same time.
    onError: (failure, { ticket, newStatus }) => {
      // Somebody else may have been faster, and then the refusal says where the card belongs.
      const currentTicket = failure instanceof ApiError ? failure.currentTicket : undefined;
      removeFromColumn(queryClient, newStatus, ticket.id);
      addToTopOfColumn(queryClient, currentTicket ?? ticket);
      if (currentTicket) queryClient.setQueryData(ticketKeys.detail(ticket.id), currentTicket);
    },
    onSettled: (_movedTicket, _failure, { ticket }) => {
      // Reloading the columns now would undo a move that the server has not answered yet.
      const isLastPendingMove =
        queryClient.isMutating({ mutationKey: MOVE_TICKET_MUTATION_KEY }) === 1;
      if (isLastPendingMove) void refreshTicketAndRelatedData(queryClient, ticket.id);
      else {
        void queryClient.invalidateQueries({ queryKey: ticketKeys.detail(ticket.id) });
        void queryClient.invalidateQueries({ queryKey: activityKeys.ofTicket(ticket.id) });
      }
    },
  });
}
