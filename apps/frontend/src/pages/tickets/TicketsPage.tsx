import { TicketFilters } from '@/features/ticket-filters/TicketFilters';
import { TicketList } from './TicketList';

export function TicketsPage() {
  return (
    <>
      <TicketFilters />
      <TicketList />
    </>
  );
}
