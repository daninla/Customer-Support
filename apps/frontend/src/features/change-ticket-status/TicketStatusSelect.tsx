import { ticketStatusSchema, type TicketResponse, type TicketStatus } from '@support-desk/shared';
import { TICKET_STATUS_APPEARANCE } from '@/entities/ticket/ticket-status-appearance';
import { TicketStatusBadge } from '@/entities/ticket/TicketStatusBadge';
import { useChangeTicketStatus } from '@/services/ticket.service';
import { showFailure } from '@/shared/lib/show-failure';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

function TicketStatusOption({ status }: { status: TicketStatus }) {
  const { label, Icon, colorClass } = TICKET_STATUS_APPEARANCE[status];

  return (
    <span className="flex items-center gap-1">
      <Icon className={colorClass} aria-hidden />
      {label}
    </span>
  );
}

export function TicketStatusSelect({ ticket }: { ticket: TicketResponse }) {
  const { mutateAsync: changeTicketStatus, isPending } = useChangeTicketStatus(ticket.id);

  if (ticket.allowedNextStatuses.length === 0) return <TicketStatusBadge status={ticket.status} />;

  const offeredStatuses = ticketStatusSchema.options.filter(
    (status) => status === ticket.status || ticket.allowedNextStatuses.includes(status),
  );

  return (
    <Select
      value={ticket.status}
      disabled={isPending}
      onValueChange={(chosenStatus) =>
        void changeTicketStatus({
          status: ticketStatusSchema.parse(chosenStatus),
          expectedCurrentStatus: ticket.status,
        }).catch(showFailure)
      }
    >
      <SelectTrigger aria-label="Status" className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {offeredStatuses.map((status) => (
          <SelectItem key={status} value={status}>
            <TicketStatusOption status={status} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
