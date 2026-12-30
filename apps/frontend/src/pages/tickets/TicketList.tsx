import { TicketCardList } from '@/entities/ticket/TicketCardList';
import { TicketTable } from '@/entities/ticket/TicketTable';
import { TicketPagination } from '@/features/ticket-filters/TicketPagination';
import { useTicketListFilters } from '@/features/ticket-filters/useTicketListFilters';
import { useTickets } from '@/services/ticket.service';
import { describeFailure } from '@/shared/api/api-error';
import { useIsMobile } from '@/shared/lib/use-mobile';
import { LoadFailedAlert } from '@/shared/ui/LoadFailedAlert';
import { TicketListEmpty } from './TicketListEmpty';
import { TicketListSkeleton } from './TicketListSkeleton';

export function TicketList() {
  const {
    filters,
    hasOwnerTabs,
    ownerTab,
    hasActiveFilters,
    changeFilters,
    sortByColumn,
    clearFilters,
  } = useTicketListFilters();
  const {
    data: ticketPage,
    error,
    isPlaceholderData: isShowingPreviousPage,
    refetch: loadTicketsAgain,
  } = useTickets(filters);
  const isPhone = useIsMobile();

  if (!ticketPage) {
    if (!error) return <TicketListSkeleton />;
    return (
      <LoadFailedAlert
        title="Could not load tickets"
        description={describeFailure(error)}
        onRetry={() => void loadTicketsAgain()}
      />
    );
  }

  const { items: tickets, totalItems, totalPages } = ticketPage;

  if (tickets.length === 0) {
    // An empty previous page says nothing about the one that is loading.
    if (isShowingPreviousPage) return <TicketListSkeleton />;
    return (
      <TicketListEmpty
        hasTicketsOnOtherPages={totalItems > 0}
        hasActiveFilters={hasActiveFilters}
        isOwnTicketsOnly={hasOwnerTabs && ownerTab === 'mine'}
        onClearFilters={clearFilters}
        onGoToFirstPage={() => changeFilters({ page: 1 })}
      />
    );
  }

  return (
    <div
      className={`flex flex-col gap-3 ${isShowingPreviousPage ? 'opacity-60' : ''}`}
      aria-busy={isShowingPreviousPage}
    >
      {isPhone ? (
        <TicketCardList tickets={tickets} />
      ) : (
        <TicketTable
          tickets={tickets}
          sortBy={filters.sortBy}
          sortDirection={filters.sortDirection}
          onSortByColumn={sortByColumn}
        />
      )}
      <TicketPagination
        page={filters.page}
        totalPages={totalPages}
        totalItems={totalItems}
        onChangePage={(page) => changeFilters({ page })}
      />
    </div>
  );
}
