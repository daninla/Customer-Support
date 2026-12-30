import { PlusIcon } from 'lucide-react';
import { Link } from 'react-router';
import { TicketCountCards } from '@/entities/ticket/TicketCountCards';
import { useStatsSummary } from '@/services/stats.service';
import { Button } from '@/shared/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/shared/ui/empty';
import { LoadedSection } from '@/shared/ui/LoadedSection';
import { listTicketCounts } from './list-ticket-counts';
import { RecentActivity } from './RecentActivity';
import { TicketCharts } from './TicketCharts';

export function DashboardPage() {
  const summary = useStatsSummary();
  const hasNoTickets = summary.data?.totalCount === 0;

  return (
    <>
      <LoadedSection name="ticket numbers" query={summary} skeletonClassName="h-20">
        {(loadedSummary) => <TicketCountCards counts={listTicketCounts(loadedSummary)} />}
      </LoadedSection>
      {hasNoTickets ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>No tickets yet</EmptyTitle>
            <EmptyDescription>Charts and activity appear with the first ticket.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link to="/tickets/new">
                <PlusIcon aria-hidden />
                Create ticket
              </Link>
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <TicketCharts />
          <RecentActivity />
        </>
      )}
    </>
  );
}
