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

/** The list's tab, view, filters, sorting and page. The URL is the only place they are stored. */
export function useTicketListFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: currentUser } = useCurrentUser();
  const urlState = readTicketListUrlState(searchParams);
  const { tab: ownerTab, view, ...filtersInUrl } = urlState;

  const hasOwnerTabs = currentUser?.role === 'SUPPORT_AGENT';
  // On "My tickets" the tab, not the address, decides whose tickets are listed.
  const isOwnTicketsOnly = hasOwnerTabs && ownerTab === 'mine';
  const filters: TicketListFilters = isOwnTicketsOnly
    ? { ...filtersInUrl, assigneeId: currentUser?.id }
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
    // Titles are read from A; for dates, priority and status the highest comes first.
    const firstDirection = sortField === 'title' ? 'asc' : 'desc';
    const reversedDirection = filters.sortDirection === 'asc' ? 'desc' : 'asc';
    changeFilters({
      sortBy: sortField,
      sortDirection: filters.sortBy === sortField ? reversedDirection : firstDirection,
    });
  };

  const clearFilters = () => {
    const { tab, view, sortBy, sortDirection } = urlState;
    // The marker tells the search box to drop text that is still waiting to be applied.
    setSearchParams(
      writeTicketListUrlState({
        ...DEFAULT_TICKET_LIST_URL_STATE,
        tab,
        view,
        sortBy,
        sortDirection,
      }),
      { state: { areFiltersCleared: true } },
    );
  };

  const hasActiveFilters =
    // The board has a column per status, so it ignores the status filter.
    (view === 'table' && filters.status.length > 0) ||
    Boolean(filters.priority) ||
    Boolean(filtersInUrl.assigneeId && !isOwnTicketsOnly) ||
    filters.search.trim() !== '';

  return {
    filters,
    hasOwnerTabs,
    ownerTab,
    isOwnTicketsOnly,
    view,
    hasActiveFilters,
    changeFilters,
    sortByColumn,
    clearFilters,
  };
}
