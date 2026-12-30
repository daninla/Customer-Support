import { useDraggable } from '@dnd-kit/core';
import type { TicketListItemResponse, TicketStatus } from '@support-desk/shared';
import { GripVerticalIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { formatTicketNumber } from '@/entities/ticket/ticket-number';
import { TicketBoardCard } from '@/entities/ticket/TicketBoardCard';
import { Button } from '@/shared/ui/button';
import { MoveTicketMenu } from './MoveTicketMenu';

interface BoardCardProps {
  ticket: TicketListItemResponse;
  isMovable: boolean;
  shouldTakeFocus: boolean;
  onFocusTaken: () => void;
  onMove: (newStatus: TicketStatus) => void;
}

export function BoardCard({
  ticket,
  isMovable,
  shouldTakeFocus,
  onFocusTaken,
  onMove,
}: BoardCardProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
    disabled: !isMovable,
  });
  const cardRef = useRef<HTMLLIElement | null>(null);

  // A moved card is a new element in another column; keyboard users continue from it.
  useEffect(() => {
    if (!shouldTakeFocus) return;
    cardRef.current?.querySelector('a')?.focus();
    onFocusTaken();
  }, [shouldTakeFocus, onFocusTaken]);

  return (
    <li
      ref={(element) => {
        cardRef.current = element;
        setNodeRef(element);
      }}
      className={`rounded-lg border bg-card p-2.5 ${isDragging ? 'opacity-40' : ''}`}
    >
      <div {...listeners} className={isMovable ? 'cursor-grab touch-manipulation' : undefined}>
        <TicketBoardCard ticket={ticket} />
      </div>
      {isMovable && (
        <div className="mt-1 -mb-1 flex justify-between">
          <Button
            ref={setActivatorNodeRef}
            variant="ghost"
            size="icon-sm"
            className="cursor-grab touch-none"
            aria-label={`Drag ${formatTicketNumber(ticket.number)}`}
            {...attributes}
            {...listeners}
          >
            <GripVerticalIcon />
          </Button>
          <MoveTicketMenu ticket={ticket} onMove={onMove} />
        </div>
      )}
    </li>
  );
}
