import { ActivityList } from '@/entities/activity/ActivityList';
import { TICKET_PRIORITY_APPEARANCE } from '@/entities/ticket/ticket-priority-appearance';
import { TICKET_STATUS_APPEARANCE } from '@/entities/ticket/ticket-status-appearance';
import { useTicketActivity } from '@/services/activity.service';
import { LoadedSection } from './LoadedSection';

const labelsOf = <Value extends string>(appearances: Record<Value, { label: string }>) =>
  Object.fromEntries(
    Object.entries<{ label: string }>(appearances).map(([value, { label }]) => [value, label]),
  ) as Record<Value, string>;

const VALUE_NAMES = {
  status: labelsOf(TICKET_STATUS_APPEARANCE),
  priority: labelsOf(TICKET_PRIORITY_APPEARANCE),
};

export function TicketHistory({ ticketId }: { ticketId: string }) {
  const activity = useTicketActivity(ticketId);

  return (
    <section aria-label="History" className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">History</h3>
      <LoadedSection name="history" query={activity} emptyText="Nothing has happened yet.">
        {(entries) => <ActivityList entries={entries} valueNames={VALUE_NAMES} />}
      </LoadedSection>
    </section>
  );
}
