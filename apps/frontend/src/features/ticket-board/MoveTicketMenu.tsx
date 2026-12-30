import type { TicketListItemResponse, TicketStatus } from '@support-desk/shared';
import { ArrowRightLeftIcon } from 'lucide-react';
import { useRef } from 'react';
import { formatTicketNumber } from '@/entities/ticket/ticket-number';
import { TICKET_STATUS_APPEARANCE } from '@/entities/ticket/ticket-status-appearance';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

interface MoveTicketMenuProps {
  ticket: TicketListItemResponse;
  onMove: (newStatus: TicketStatus) => void;
}

/** The way to change a status on the board without dragging. */
export function MoveTicketMenu({ ticket, onMove }: MoveTicketMenuProps) {
  const hasChosenStatus = useRef(false);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Change status of ${formatTicketNumber(ticket.number)}`}
        >
          <ArrowRightLeftIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        // The card is leaving, so focus follows it rather than returning to this button.
        onCloseAutoFocus={(event) => {
          if (hasChosenStatus.current) event.preventDefault();
        }}
      >
        <DropdownMenuLabel>Move to</DropdownMenuLabel>
        {ticket.allowedNextStatuses.map((status) => {
          const { label, Icon, colorClass } = TICKET_STATUS_APPEARANCE[status];
          return (
            <DropdownMenuItem
              key={status}
              onSelect={() => {
                hasChosenStatus.current = true;
                onMove(status);
              }}
            >
              <Icon className={colorClass} aria-hidden />
              {label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
