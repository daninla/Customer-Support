import type { CreateTicketRequest, TicketResponse } from '@support-desk/shared';
import { useState } from 'react';
import { useUpdateTicket } from '@/services/ticket.service';
import { findChangedTicketFields } from './find-changed-ticket-fields';
import { TicketForm } from './TicketForm';

export function EditTicketForm({ ticket }: { ticket: TicketResponse }) {
  const { mutateAsync: updateTicket } = useUpdateTicket(ticket.id);
  // The ticket as the form first showed it. Comparing with a later read would send back fields
  // the user never touched and overwrite somebody else's edit.
  const [ticketWhenOpened] = useState(ticket);
  const ticketAddress = `/tickets/${ticket.id}`;

  const saveChanges = async (editedTicket: CreateTicketRequest) => {
    const changedFields = findChangedTicketFields(ticketWhenOpened, editedTicket);
    if (Object.keys(changedFields).length > 0) await updateTicket(changedFields);
    return ticketAddress;
  };

  return (
    <TicketForm
      initialValues={{
        title: ticketWhenOpened.title,
        description: ticketWhenOpened.description,
        priority: ticketWhenOpened.priority,
        customerName: ticketWhenOpened.customerName,
        customerEmail: ticketWhenOpened.customerEmail,
      }}
      submitLabel="Save changes"
      cancelAddress={ticketAddress}
      save={saveChanges}
    />
  );
}
