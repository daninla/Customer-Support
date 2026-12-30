import { Link, useParams } from 'react-router';
import { EditTicketForm } from '@/features/ticket-form/EditTicketForm';
import { Button } from '@/shared/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/ui/empty';
import { TicketLoader } from './TicketLoader';

export function EditTicketPage() {
  const { ticketId = '' } = useParams();

  return (
    <TicketLoader key={ticketId} ticketId={ticketId} shouldAlwaysReadAgain>
      {(ticket) =>
        ticket.permissions.canEdit ? (
          <EditTicketForm ticket={ticket} />
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>You cannot edit this ticket</EmptyTitle>
              <EmptyDescription>It is not assigned to you.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="outline">
                <Link to={`/tickets/${ticket.id}`}>Back to the ticket</Link>
              </Button>
            </EmptyContent>
          </Empty>
        )
      }
    </TicketLoader>
  );
}
