import type { ActivityType, UserReference } from '@support-desk/shared';

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  previousValue: string | null;
  newValue: string | null;
  actor: UserReference;
  createdAt: Date;
}
