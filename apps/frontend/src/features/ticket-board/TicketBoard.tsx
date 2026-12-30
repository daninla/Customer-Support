import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  ticketStatusSchema,
  type TicketListItemResponse,
  type TicketStatus,
} from '@support-desk/shared';
import { useCallback, useState } from 'react';
import { TicketBoardCard } from '@/entities/ticket/TicketBoardCard';
import { useMoveTicket, type BoardFilters } from '@/services/ticket.service';
import { ApiError } from '@/shared/api/api-error';
import { showFailure } from '@/shared/lib/show-failure';
import {
  DRAG_INSTRUCTIONS,
  dragAnnouncements,
  findColumnUnderCard,
  jumpBetweenColumns,
} from './board-drag';
import { BoardColumn } from './BoardColumn';

interface TicketBoardProps {
  filters: BoardFilters;
  hasActiveFilters: boolean;
}

export function TicketBoard({ filters, hasActiveFilters }: TicketBoardProps) {
  const { mutateAsync: moveTicket } = useMoveTicket();
  const [draggedTicket, setDraggedTicket] = useState<TicketListItemResponse | null>(null);
  const [ticketToFocus, setTicketToFocus] = useState<{
    ticketId: string;
    status: TicketStatus;
  } | null>(null);
  // Stable, because the cards call it from an effect.
  const forgetTicketToFocus = useCallback(() => setTicketToFocus(null), []);

  const sensors = useSensors(
    // A distance and a delay, so that clicking a card and scrolling on a phone still work.
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: jumpBetweenColumns }),
  );

  const changeStatus = (ticket: TicketListItemResponse, newStatus: TicketStatus) => {
    setTicketToFocus({ ticketId: ticket.id, status: newStatus });
    void moveTicket({ ticket, newStatus }).catch((failure: unknown) => {
      const currentTicket = failure instanceof ApiError ? failure.currentTicket : undefined;
      setTicketToFocus({ ticketId: ticket.id, status: (currentTicket ?? ticket).status });
      showFailure(failure);
    });
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={findColumnUnderCard}
      accessibility={{
        announcements: dragAnnouncements,
        screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS },
      }}
      onDragStart={({ active }) =>
        setDraggedTicket((active.data.current as { ticket: TicketListItemResponse }).ticket)
      }
      onDragCancel={() => setDraggedTicket(null)}
      onDragEnd={({ over }) => {
        setDraggedTicket(null);
        const newStatus = ticketStatusSchema.safeParse(over?.id).data;
        if (draggedTicket && newStatus && draggedTicket.allowedNextStatuses.includes(newStatus)) {
          changeStatus(draggedTicket, newStatus);
        }
      }}
    >
      <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
        {ticketStatusSchema.options.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            filters={filters}
            hasActiveFilters={hasActiveFilters}
            draggedTicket={draggedTicket}
            ticketToFocus={ticketToFocus}
            onFocusTaken={forgetTicketToFocus}
            onMove={changeStatus}
          />
        ))}
      </div>
      {/* Drawn above the columns, which would otherwise clip the card. No drop animation: it
          would fly back to where the card no longer is. */}
      <DragOverlay dropAnimation={null}>
        {draggedTicket && (
          <div className="cursor-grabbing rounded-lg border bg-card p-2.5 shadow-lg">
            <TicketBoardCard ticket={draggedTicket} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
