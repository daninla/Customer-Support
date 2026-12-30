import type { ActivityEntry } from './activity-entry.js';

export const ACTIVITY_REPOSITORY = Symbol('ActivityRepository');

export interface ActivityRepository {
  /** Oldest first. The caller must already know that the user may see the ticket. */
  findAllOfTicket(ticketId: string): Promise<ActivityEntry[]>;
}
