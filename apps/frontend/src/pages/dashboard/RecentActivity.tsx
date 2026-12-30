import { Link } from 'react-router';
import { ActivityList } from '@/entities/activity/ActivityList';
import { formatTicketNumber } from '@/entities/ticket/ticket-number';
import { TICKET_VALUE_NAMES } from '@/entities/ticket/ticket-value-names';
import { useRecentActivity } from '@/services/stats.service';
import { LoadedSection } from '@/shared/ui/LoadedSection';
import { DashboardSection } from './DashboardSection';

export function RecentActivity() {
  const recentActivity = useRecentActivity();

  return (
    <DashboardSection title="Recent activity">
      <LoadedSection
        name="recent activity"
        query={recentActivity}
        emptyText="Nothing has happened yet."
      >
        {(entries) => (
          <ActivityList
            entries={entries}
            valueNames={TICKET_VALUE_NAMES}
            renderSubject={({ ticket }) => (
              <Link to={`/tickets/${ticket.id}`} className="underline underline-offset-4">
                {formatTicketNumber(ticket.number)} {ticket.title}
              </Link>
            )}
          />
        )}
      </LoadedSection>
    </DashboardSection>
  );
}
