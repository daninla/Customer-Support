import { PlusIcon } from 'lucide-react';
import { Link } from 'react-router';
import { TicketBoard } from '@/features/ticket-board/TicketBoard';
import { TicketFilters } from '@/features/ticket-filters/TicketFilters';
import { TicketOwnerTabs } from '@/features/ticket-filters/TicketOwnerTabs';
import { TicketViewSwitch } from '@/features/ticket-filters/TicketViewSwitch';
import { useTicketListFilters } from '@/features/ticket-filters/useTicketListFilters';
import { Button } from '@/shared/ui/button';
import { TicketList } from './TicketList';

export function TicketsPage() {
  const { filters, view, hasActiveFilters } = useTicketListFilters();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TicketViewSwitch />
        <Button asChild>
          <Link to="/tickets/new">
            <PlusIcon aria-hidden />
            Create ticket
          </Link>
        </Button>
      </div>
      <TicketOwnerTabs>
        <TicketFilters />
        {view === 'board' ? (
          <TicketBoard filters={filters} hasActiveFilters={hasActiveFilters} />
        ) : (
          <TicketList />
        )}
      </TicketOwnerTabs>
    </>
  );
}
