import { useDroppable } from '@dnd-kit/core';
import type { TicketListItemResponse, TicketStatus } from '@support-desk/shared';
import { TICKET_STATUS_APPEARANCE } from '@/entities/ticket/ticket-status-appearance';
import { useBoardColumn, type BoardFilters } from '@/services/ticket.service';
import { describeFailure } from '@/shared/api/api-error';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { LoadFailedAlert } from '@/shared/ui/LoadFailedAlert';
import { Skeleton } from '@/shared/ui/skeleton';
import { BoardCard } from './BoardCard';

const PLACEHOLDER_CARD_COUNT = 3;

interface BoardColumnProps {
  status: TicketStatus;
  filters: BoardFilters;
  hasActiveFilters: boolean;
  /** The card being dragged, if any. */
  draggedTicket: TicketListItemResponse | null;
  ticketToFocus: { ticketId: string; status: TicketStatus } | null;
  onFocusTaken: () => void;
  onMove: (ticket: TicketListItemResponse, newStatus: TicketStatus) => void;
}

export function BoardColumn({
  status,
  filters,
  hasActiveFilters,
  draggedTicket,
  ticketToFocus,
  onFocusTaken,
  onMove,
}: BoardColumnProps) {
  const {
    data: column,
    error,
    isPlaceholderData: isShowingPreviousCards,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError: hasFailedToLoadMore,
    fetchNextPage,
    refetch: loadColumnAgain,
  } = useBoardColumn(status, filters);

  const isSourceColumn = draggedTicket?.status === status;
  const isAllowedTarget = draggedTicket?.allowedNextStatuses.includes(status) ?? false;
  const isForbiddenTarget = draggedTicket !== null && !isAllowedTarget && !isSourceColumn;
  // The source column stays a target, so that a card can be put back.
  const { setNodeRef, isOver } = useDroppable({ id: status, disabled: isForbiddenTarget });

  const { label, Icon, colorClass } = TICKET_STATUS_APPEARANCE[status];
  // Pages can overlap when tickets change between two requests.
  const tickets = [
    ...new Map(
      column?.pages.flatMap((page) => page.items).map((ticket) => [ticket.id, ticket]),
    ).values(),
  ];

  const dragClass = isAllowedTarget
    ? `border-dashed border-ring ${isOver ? 'bg-accent' : ''}`
    : isForbiddenTarget
      ? 'opacity-40'
      : '';

  return (
    <section
      ref={setNodeRef}
      data-board-column={status}
      aria-label={label}
      className={`flex w-64 shrink-0 flex-col rounded-lg border bg-muted/40 xl:w-auto xl:flex-1 ${dragClass}`}
    >
      <header className="flex items-center gap-2 border-b px-3 py-2">
        <Icon className={`size-4 ${colorClass}`} aria-hidden />
        <h2 className="font-medium">{label}</h2>
        {column && (
          <Badge variant="secondary" className="ml-auto tabular-nums">
            {column.pages[0]?.totalItems}
          </Badge>
        )}
      </header>
      <div
        className={`flex max-h-[calc(100svh-15rem)] min-h-40 flex-col gap-2 overflow-y-auto p-2 ${isShowingPreviousCards ? 'opacity-60' : ''}`}
        aria-busy={isShowingPreviousCards}
      >
        {!column && !error && (
          <div
            role="status"
            aria-label={`Loading ${label} tickets`}
            className="flex flex-col gap-2"
          >
            {Array.from({ length: PLACEHOLDER_CARD_COUNT }, (_, cardIndex) => (
              <Skeleton key={cardIndex} className="h-24 w-full" />
            ))}
          </div>
        )}
        {!column && error && (
          <LoadFailedAlert
            title="Could not load tickets"
            description={describeFailure(error)}
            onRetry={() => void loadColumnAgain()}
          />
        )}
        {column && tickets.length === 0 && (
          <p className="py-4 text-center text-muted-foreground">
            {hasActiveFilters ? 'Nothing matches' : 'No tickets'}
          </p>
        )}
        <ul className="flex flex-col gap-2">
          {tickets.map((ticket) => (
            <BoardCard
              key={ticket.id}
              ticket={ticket}
              isMovable={ticket.allowedNextStatuses.length > 0 && !isShowingPreviousCards}
              shouldTakeFocus={
                ticketToFocus?.ticketId === ticket.id && ticketToFocus.status === ticket.status
              }
              onFocusTaken={onFocusTaken}
              onMove={(newStatus) => onMove(ticket, newStatus)}
            />
          ))}
        </ul>
        {hasFailedToLoadMore && (
          <p role="alert" className="text-center text-destructive">
            Could not load more tickets.
          </p>
        )}
        {hasNextPage && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            {hasFailedToLoadMore ? 'Try again' : 'Show more'}
          </Button>
        )}
      </div>
    </section>
  );
}
