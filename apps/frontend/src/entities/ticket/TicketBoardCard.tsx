import type { TicketListItemResponse } from '@support-desk/shared';
import { Link } from 'react-router';
import { formatTicketNumber } from './ticket-number';
import { TicketPriorityLabel } from './TicketPriorityLabel';

export function TicketBoardCard({ ticket }: { ticket: TicketListItemResponse }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-muted-foreground tabular-nums">
        {formatTicketNumber(ticket.number)}
      </span>
      <Link
        to={`/tickets/${ticket.id}`}
        // Otherwise the browser drags the link itself instead of the card.
        draggable={false}
        className="rounded-sm font-medium wrap-anywhere underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
      >
        {ticket.title}
      </Link>
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        <TicketPriorityLabel priority={ticket.priority} />
        <span className="text-muted-foreground">{ticket.assignee?.name ?? 'Unassigned'}</span>
      </div>
    </div>
  );
}
