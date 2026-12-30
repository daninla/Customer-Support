import type { ActivityEntryResponse, TicketPriority, TicketStatus } from '@support-desk/shared';

/** How the history calls stored values. Passed in, because entities do not import each other. */
export interface TicketValueNames {
  status: Record<TicketStatus, string>;
  priority: Record<TicketPriority, string>;
}

const EDITED_FIELD_NAMES: Record<string, string> = {
  title: 'title',
  description: 'description',
  customerName: 'customer name',
  customerEmail: 'customer email',
};

const listFormat = new Intl.ListFormat('en-US', { type: 'conjunction' });

function describeAssigneeChange(previousName: string | null, newName: string | null): string {
  if (!newName) return `unassigned ${previousName}`;
  if (!previousName) return `assigned the ticket to ${newName}`;
  return `reassigned the ticket from ${previousName} to ${newName}`;
}

/** What the actor did, as the rest of a sentence that starts with their name. */
export function describeActivity(
  { type, previousValue, newValue }: ActivityEntryResponse,
  valueNames: TicketValueNames,
): string {
  const nameIn = (names: Record<string, string>, value: string | null) =>
    (value && names[value]) || value;

  switch (type) {
    case 'TICKET_CREATED':
      return 'created the ticket';
    case 'STATUS_CHANGED':
      return `changed status from ${nameIn(valueNames.status, previousValue)} to ${nameIn(valueNames.status, newValue)}`;
    case 'PRIORITY_CHANGED':
      return `changed priority from ${nameIn(valueNames.priority, previousValue)} to ${nameIn(valueNames.priority, newValue)}`;
    case 'ASSIGNEE_CHANGED':
      return describeAssigneeChange(previousValue, newValue);
    case 'DETAILS_UPDATED': {
      const fieldNames = (newValue ?? '')
        .split(', ')
        .map((field) => nameIn(EDITED_FIELD_NAMES, field) ?? field);
      return `edited ${listFormat.format(fieldNames)}`;
    }
    case 'COMMENT_ADDED':
      return 'added a comment';
  }
}
