import { useCurrentUser } from '@/services/auth.service';
import { useCreateTicket } from '@/services/ticket.service';
import { AssigneeField } from './AssigneeField';
import { TicketForm } from './TicketForm';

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

  return (
    <TicketForm
      initialValues={EMPTY_TICKET}
      submitLabel="Create ticket"
      cancelAddress="/tickets"
      save={async (newTicket) => `/tickets/${(await createTicket(newTicket)).id}`}
      // An agent's ticket is always assigned to them, so only an Admin is asked.
      renderExtraFields={(control) =>
        currentUser?.role === 'ADMIN' && <AssigneeField control={control} />
      }
    />
  );
}
