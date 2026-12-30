import { useParams } from 'react-router';
import { TicketLoader } from './TicketLoader';
import { TicketView } from './TicketView';

export function TicketPage() {
  const { ticketId = '' } = useParams();

  return (
    <TicketLoader key={ticketId} ticketId={ticketId}>
      {(ticket) => <TicketView ticket={ticket} />}
    </TicketLoader>
  );
}
