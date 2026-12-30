import type { ActivityEntry } from '../../activity/domain/activity-entry.js';

export const RECENT_ACTIVITY_LENGTH = 10;

export interface RecentActivityEntry extends ActivityEntry {
  ticket: { id: string; number: number; title: string };
}
