import { useCurrentUser } from '@/services/auth.service';
import { useCreateTicket } from '@/services/ticket.service';
import { AssigneeField } from './AssigneeField';
import { createTicketWithAssigneeSchema, TicketForm } from './TicketForm';

const EMPTY_TICKET = {
  title: '',
  description: '',
  priority: 'MEDIUM',
  customerName: '',
  customerEmail: '',
} as const;

export function CreateTicketForm() {
  const { data: currentUser } = useCurrentUser();
  const { mutateAsync: createTicket } = useCreateTicket();
  // An agent's ticket is always assigned to them, so only an Admin is asked.
  const isAskedForAssignee = currentUser?.role === 'ADMIN';

  return (
    <TicketForm
      savedValues={EMPTY_TICKET}
      submitLabel="Create ticket"
      cancelAddress="/tickets"
      validationSchema={isAskedForAssignee ? createTicketWithAssigneeSchema : undefined}
      save={async (newTicket) => `/tickets/${(await createTicket(newTicket)).id}`}
      renderExtraFields={(control) => isAskedForAssignee && <AssigneeField control={control} />}
    />
  );
}
