import { InboxIcon, SearchXIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/shared/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui/empty';

interface TicketListEmptyProps {
  hasTicketsOnOtherPages: boolean;
  hasActiveFilters: boolean;
  isOwnTicketsOnly: boolean;
  onClearFilters: () => void;
  onGoToFirstPage: () => void;
}

export function TicketListEmpty({
  hasTicketsOnOtherPages,
  hasActiveFilters,
  isOwnTicketsOnly,
  onClearFilters,
  onGoToFirstPage,
}: TicketListEmptyProps) {
  if (hasTicketsOnOtherPages) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>This page is empty</EmptyTitle>
          <EmptyDescription>The list has fewer pages than the address asks for.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={onGoToFirstPage}>
            Go to the first page
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (hasActiveFilters) {
    return (
      <section aria-label="Nothing found">
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No tickets match these filters</EmptyTitle>
            <EmptyDescription>Try a different search or fewer filters.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          </EmptyContent>
        </Empty>
      </section>
    );
  }

  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <InboxIcon />
        </EmptyMedia>
        <EmptyTitle>
          {isOwnTicketsOnly ? 'No tickets assigned to you' : 'No tickets yet'}
        </EmptyTitle>
        <EmptyDescription>
          {isOwnTicketsOnly
            ? 'Tickets you create or are given appear here.'
            : 'Tickets appear here once they are created.'}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to="/tickets/new">Create ticket</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
