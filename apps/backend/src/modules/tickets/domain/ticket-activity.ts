import type { ActivityType } from '@support-desk/shared';
import type { Ticket, TicketDetails } from './ticket.js';

export interface NewActivityEntry {
  type: ActivityType;
  previousValue: string | null;
  newValue: string | null;
}

/** Compares an edit with the saved ticket: what really changes, and how history records it. */
export function describeDetailsChange(
  savedTicket: Ticket,
  requestedDetails: Partial<TicketDetails>,
): { changedDetails: Partial<TicketDetails>; activityEntries: NewActivityEntry[] } {
  const requestedFieldNames = Object.keys(requestedDetails) as (keyof TicketDetails)[];
  const changedFieldNames = requestedFieldNames.filter(
    (fieldName) =>
      requestedDetails[fieldName] !== undefined &&
      requestedDetails[fieldName] !== savedTicket[fieldName],
  );
  const changedDetails: Partial<TicketDetails> = Object.fromEntries(
    changedFieldNames.map((fieldName) => [fieldName, requestedDetails[fieldName]]),
  );
  const activityEntries: NewActivityEntry[] = [];

  // Priority has its own entry with the old and the new value.
  if (changedDetails.priority) {
    activityEntries.push({
      type: 'PRIORITY_CHANGED',
      previousValue: savedTicket.priority,
      newValue: changedDetails.priority,
    });
  }
  const otherChangedFieldNames = changedFieldNames.filter((fieldName) => fieldName !== 'priority');
  if (otherChangedFieldNames.length > 0) {
    activityEntries.push({
      type: 'DETAILS_UPDATED',
      previousValue: null,
      newValue: otherChangedFieldNames.join(', '),
    });
  }

  return { changedDetails, activityEntries };
}
