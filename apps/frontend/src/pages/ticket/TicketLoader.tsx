import type { TicketResponse } from '@support-desk/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useTicket } from '@/services/ticket.service';
import { ApiError, describeFailure } from '@/shared/api/api-error';
import { Button } from '@/shared/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/ui/empty';
import { LoadFailedAlert } from '@/shared/ui/LoadFailedAlert';
import { Skeleton } from '@/shared/ui/skeleton';

interface TicketLoaderProps {
  ticketId: string;
  shouldAlwaysReadAgain?: boolean;
  children: (ticket: TicketResponse) => ReactNode;
}

/** A malformed id is refused as invalid input, which for the reader is also "no such ticket". */
function isMissingTicket(failure: unknown): boolean {
  return failure instanceof ApiError && (failure.status === 404 || failure.status === 400);
}

export function TicketLoader({ ticketId, shouldAlwaysReadAgain, children }: TicketLoaderProps) {
  const {
    data: ticket,
    error,
    refetch: loadTicketAgain,
  } = useTicket(ticketId, { shouldAlwaysReadAgain });

  if (isMissingTicket(error)) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Ticket not found</EmptyTitle>
          <EmptyDescription>It may have been deleted, or the address is wrong.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild variant="outline">
            <Link to="/tickets">Back to tickets</Link>
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  if (ticket) return children(ticket);

  if (error) {
    return (
      <LoadFailedAlert
        title="Could not load the ticket"
        description={describeFailure(error)}
        onRetry={() => void loadTicketAgain()}
      />
    );
  }

  return (
    <div role="status" aria-label="Loading ticket" className="flex flex-col gap-3">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
