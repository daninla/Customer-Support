import type { TicketSortField } from '@support-desk/shared';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/services/auth.service';
import type { TicketListFilters } from '@/services/ticket.service';
import {
  DEFAULT_TICKET_LIST_URL_STATE,
  readTicketListUrlState,
  writeTicketListUrlState,
  type TicketListUrlState,
} from './ticket-list-search-params';

/** The list's tab, filters, sorting and page. The URL is the only place they are stored. */
export function useTicketListFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: currentUser } = useCurrentUser();
  const urlState = readTicketListUrlState(searchParams);
  const { tab: ownerTab, ...filtersInUrl } = urlState;

  // For an agent the tab, not the address, decides whose tickets are listed.
  const hasOwnerTabs = currentUser?.role === 'SUPPORT_AGENT';
  const agentsAssigneeId = ownerTab === 'mine' ? currentUser?.id : undefined;
  const filters: TicketListFilters = hasOwnerTabs
    ? { ...filtersInUrl, assigneeId: agentsAssigneeId }
    : filtersInUrl;

  // Any change to what is listed starts again from the first page.
  const changeFilters = (
    changes: Partial<TicketListUrlState>,
    { shouldReplaceHistoryEntry = false } = {},
  ) =>
    setSearchParams(writeTicketListUrlState({ ...urlState, page: 1, ...changes }), {
      replace: shouldReplaceHistoryEntry,
    });

  const sortByColumn = (sortField: TicketSortField) => {
    const isReversing = filters.sortBy === sortField && filters.sortDirection === 'desc';
    changeFilters({ sortBy: sortField, sortDirection: isReversing ? 'asc' : 'desc' });
  };

  const clearFilters = () => {
    const { tab, sortBy, sortDirection } = urlState;
    // The marker tells the search box to drop text that is still waiting to be applied.
    setSearchParams(
      writeTicketListUrlState({ ...DEFAULT_TICKET_LIST_URL_STATE, tab, sortBy, sortDirection }),
      { state: { areFiltersCleared: true } },
    );
  };

  const hasActiveFilters =
    filters.status.length > 0 ||
    Boolean(filters.priority) ||
    Boolean(filtersInUrl.assigneeId && !hasOwnerTabs) ||
    filters.search.trim() !== '';

  return {
    filters,
    hasOwnerTabs,
    ownerTab,
    hasActiveFilters,
    changeFilters,
    sortByColumn,
    clearFilters,
  };
}
