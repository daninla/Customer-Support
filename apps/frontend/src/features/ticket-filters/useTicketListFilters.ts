import type { TicketSortField } from '@support-desk/shared';
import { useSearchParams } from 'react-router';
import type { TicketListFilters } from '@/services/ticket.service';
import {
  DEFAULT_TICKET_LIST_FILTERS,
  readTicketListFilters,
  writeTicketListFilters,
} from './ticket-list-search-params';

/** The list's filters, sorting and page. The URL is the only place they are stored. */
export function useTicketListFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readTicketListFilters(searchParams);

  // Any change to what is listed starts again from the first page.
  const changeFilters = (
    changes: Partial<TicketListFilters>,
    { shouldReplaceHistoryEntry = false } = {},
  ) =>
    setSearchParams(writeTicketListFilters({ ...filters, page: 1, ...changes }), {
      replace: shouldReplaceHistoryEntry,
    });

  const sortByColumn = (sortField: TicketSortField) => {
    const isReversing = filters.sortBy === sortField && filters.sortDirection === 'desc';
    changeFilters({ sortBy: sortField, sortDirection: isReversing ? 'asc' : 'desc' });
  };

  const clearFilters = () => {
    const { sortBy, sortDirection } = filters;
    // The marker tells the search box to drop text that is still waiting to be applied.
    setSearchParams(
      writeTicketListFilters({ ...DEFAULT_TICKET_LIST_FILTERS, sortBy, sortDirection }),
      { state: { areFiltersCleared: true } },
    );
  };

  const hasActiveFilters =
    filters.status.length > 0 ||
    Boolean(filters.priority) ||
    Boolean(filters.assigneeId) ||
    filters.search.trim() !== '';

  return { filters, hasActiveFilters, changeFilters, sortByColumn, clearFilters };
}
