import { PlusIcon } from 'lucide-react';
import { Link } from 'react-router';
import { TicketFilters } from '@/features/ticket-filters/TicketFilters';
import { TicketOwnerTabs } from '@/features/ticket-filters/TicketOwnerTabs';
import { Button } from '@/shared/ui/button';
import { TicketList } from './TicketList';

export function TicketsPage() {
  return (
    <>
      <Button asChild className="self-end">
        <Link to="/tickets/new">
          <PlusIcon aria-hidden />
          Create ticket
        </Link>
      </Button>
      <TicketOwnerTabs>
        <TicketFilters />
        <TicketList />
      </TicketOwnerTabs>
    </>
  );
}
