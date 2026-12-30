import type { CreateTicketRequest, TicketResponse } from '@support-desk/shared';
import { useUpdateTicket } from '@/services/ticket.service';
import { findChangedTicketFields } from './find-changed-ticket-fields';
import { TicketForm } from './TicketForm';

export function EditTicketForm({ ticket }: { ticket: TicketResponse }) {
  const { mutateAsync: updateTicket } = useUpdateTicket(ticket.id);
  const ticketAddress = `/tickets/${ticket.id}`;

  const saveChanges = async (editedTicket: CreateTicketRequest) => {
    // Untouched fields follow the latest ticket, so only what the user changed differs from it.
    const changedFields = findChangedTicketFields(ticket, editedTicket);
    if (Object.keys(changedFields).length > 0) await updateTicket(changedFields);
    return ticketAddress;
  };

  return (
    <TicketForm
      savedValues={{
        title: ticket.title,
        description: ticket.description,
        priority: ticket.priority,
        customerName: ticket.customerName,
        customerEmail: ticket.customerEmail,
      }}
      submitLabel="Save changes"
      cancelAddress={ticketAddress}
      save={saveChanges}
    />
  );
}
