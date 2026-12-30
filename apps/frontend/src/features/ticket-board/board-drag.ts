import {
  KeyboardCode,
  pointerWithin,
  rectIntersection,
  type Announcements,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { ticketStatusSchema, type TicketListItemResponse } from '@support-desk/shared';
import { formatTicketNumber } from '@/entities/ticket/ticket-number';
import { TICKET_STATUS_APPEARANCE } from '@/entities/ticket/ticket-status-appearance';

/**
 * A card is over a column only when the pointer, or with a keyboard the card itself, is in it.
 * Choosing the nearest column instead would turn a drop on a forbidden one into a move.
 */
export const findColumnUnderCard: CollisionDetection = (dragPosition) =>
  dragPosition.pointerCoordinates ? pointerWithin(dragPosition) : rectIntersection(dragPosition);

/** Left and right arrows jump between the columns that accept the card, skipping the others. */
export const jumpBetweenColumns: KeyboardCoordinateGetter = (event, { context }) => {
  const step =
    event.code === KeyboardCode.Right ? 1 : event.code === KeyboardCode.Left ? -1 : undefined;
  const { collisionRect, droppableRects, droppableContainers, over } = context;
  if (!step || !collisionRect) return undefined;
  event.preventDefault();

  const columnsFromLeftToRight = droppableContainers
    .getEnabled()
    .flatMap((column) => {
      const rect = droppableRects.get(column.id);
      return rect ? [{ id: column.id, rect }] : [];
    })
    .sort((first, second) => first.rect.left - second.rect.left);
  const currentIndex = columnsFromLeftToRight.findIndex((column) => column.id === over?.id);
  const nextColumn = columnsFromLeftToRight[currentIndex + step];
  if (currentIndex < 0 || !nextColumn) return undefined;

  const { rect } = nextColumn;
  return { x: rect.left + (rect.width - collisionRect.width) / 2, y: collisionRect.top };
};

export const DRAG_INSTRUCTIONS =
  'Press Space to pick up the ticket, the left and right arrows to choose a column, ' +
  'Space to drop it there, or Escape to cancel.';

const columnName = (columnId: unknown) =>
  TICKET_STATUS_APPEARANCE[ticketStatusSchema.parse(columnId)].label;

const ticketName = (dragged: { data: { current?: unknown } }) =>
  formatTicketNumber((dragged.data.current as { ticket: TicketListItemResponse }).ticket.number);

// The library's own messages read out internal ids.
export const dragAnnouncements: Announcements = {
  onDragStart: ({ active }) => `${ticketName(active)} was picked up.`,
  onDragOver: ({ active, over }) =>
    over
      ? `${ticketName(active)} is over ${columnName(over.id)}.`
      : `${ticketName(active)} is not over a column.`,
  onDragEnd: ({ active, over }) =>
    over
      ? `${ticketName(active)} was dropped on ${columnName(over.id)}.`
      : `${ticketName(active)} was not moved.`,
  onDragCancel: ({ active }) => `Moving ${ticketName(active)} was cancelled.`,
};
