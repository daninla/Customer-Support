import type { TicketListItemResponse } from '@support-desk/shared';
import { Link } from 'react-router';
import { formatDate } from '@/shared/lib/format-date';
import { formatTicketNumber } from './ticket-number';
import { TicketPriorityLabel } from './TicketPriorityLabel';
import { TicketStatusBadge } from './TicketStatusBadge';

export function TicketCardList({ tickets }: { tickets: TicketListItemResponse[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {tickets.map((ticket) => (
        <li key={ticket.id} className="flex flex-col gap-1.5 rounded-lg border p-3">
          <div className="flex justify-between gap-2 text-xs text-muted-foreground tabular-nums">
            <span>{formatTicketNumber(ticket.number)}</span>
            <span>Updated {formatDate(ticket.updatedAt)}</span>
          </div>
          <div>
            <Link
              to={`/tickets/${ticket.id}`}
              className="rounded-sm font-medium wrap-anywhere underline-offset-4 outline-ring hover:underline focus-visible:outline-2"
            >
              {ticket.title}
            </Link>
            <div className="text-xs text-muted-foreground">{ticket.customerName}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <TicketStatusBadge status={ticket.status} />
            <TicketPriorityLabel priority={ticket.priority} />
            <span className="ml-auto text-muted-foreground">
              {ticket.assignee?.name ?? 'Unassigned'}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
