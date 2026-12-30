import type { RecentActivityEntryResponse } from '@support-desk/shared';
import { toActivityEntryResponse } from '../../../common/activity-entry-response.mapper.js';
import type { RecentActivityEntry } from '../domain/recent-activity.js';

export function toRecentActivityEntryResponse(
  entry: RecentActivityEntry,
): RecentActivityEntryResponse {
  return { ...toActivityEntryResponse(entry), ticket: entry.ticket };
}
