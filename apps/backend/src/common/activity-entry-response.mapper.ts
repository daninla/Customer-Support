import type { ActivityEntryResponse, ActivityType, UserReference } from '@support-desk/shared';

interface ActivityEntryToRespondWith {
  id: string;
  type: ActivityType;
  previousValue: string | null;
  newValue: string | null;
  actor: UserReference;
  createdAt: Date;
}

/** Used by the history of a ticket and by the dashboard feed. */
export function toActivityEntryResponse(entry: ActivityEntryToRespondWith): ActivityEntryResponse {
  return {
    id: entry.id,
    type: entry.type,
    previousValue: entry.previousValue,
    newValue: entry.newValue,
    actor: entry.actor,
    createdAt: entry.createdAt.toISOString(),
  };
}
