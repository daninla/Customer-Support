import type { ActivityEntry } from './activity-entry.js';

export const ACTIVITY_REPOSITORY = Symbol('ActivityRepository');

export interface ActivityRepository {
  /** Oldest first. The caller must already know that the ticket exists. */
  findAllOfTicket(ticketId: string): Promise<ActivityEntry[]>;
}
