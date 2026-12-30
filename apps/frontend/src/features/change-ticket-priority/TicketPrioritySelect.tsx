import { ticketPrioritySchema, type TicketResponse } from '@support-desk/shared';
import { TicketPriorityLabel } from '@/entities/ticket/TicketPriorityLabel';
import { useUpdateTicket } from '@/services/ticket.service';
import { showFailure } from '@/shared/lib/show-failure';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select';

export function TicketPrioritySelect({ ticket }: { ticket: TicketResponse }) {
  const { mutateAsync: updateTicket, isPending } = useUpdateTicket(ticket.id);

  if (!ticket.permissions.canEdit) return <TicketPriorityLabel priority={ticket.priority} />;

  return (
    <Select
      value={ticket.priority}
      disabled={isPending}
      onValueChange={(chosenPriority) =>
        void updateTicket({ priority: ticketPrioritySchema.parse(chosenPriority) }).catch(
          showFailure,
        )
      }
    >
      <SelectTrigger aria-label="Priority" className="w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        {ticketPrioritySchema.options.map((priority) => (
          <SelectItem key={priority} value={priority}>
            <TicketPriorityLabel priority={priority} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
