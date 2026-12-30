import type { TicketPriority, TicketStatus } from '@support-desk/shared';
import { TICKET_PRIORITY_APPEARANCE } from './ticket-priority-appearance';
import { TICKET_STATUS_APPEARANCE } from './ticket-status-appearance';

const labelsOf = <Value extends string>(appearances: Record<Value, { label: string }>) =>
  Object.fromEntries(
    Object.entries<{ label: string }>(appearances).map(([value, { label }]) => [value, label]),
  ) as Record<Value, string>;

/** How stored statuses and priorities are called in sentences about a ticket. */
export const TICKET_VALUE_NAMES: {
  status: Record<TicketStatus, string>;
  priority: Record<TicketPriority, string>;
} = {
  status: labelsOf(TICKET_STATUS_APPEARANCE),
  priority: labelsOf(TICKET_PRIORITY_APPEARANCE),
};
