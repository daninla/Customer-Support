import { ActivityList } from '@/entities/activity/ActivityList';
import { TICKET_VALUE_NAMES } from '@/entities/ticket/ticket-value-names';
import { useTicketActivity } from '@/services/activity.service';
import { LoadedSection } from '@/shared/ui/LoadedSection';

export function TicketHistory({ ticketId }: { ticketId: string }) {
  const activity = useTicketActivity(ticketId);

  return (
    <section aria-label="History" className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">History</h3>
      <LoadedSection name="history" query={activity} emptyText="Nothing has happened yet.">
        {(entries) => <ActivityList entries={entries} valueNames={TICKET_VALUE_NAMES} />}
      </LoadedSection>
    </section>
  );
}
