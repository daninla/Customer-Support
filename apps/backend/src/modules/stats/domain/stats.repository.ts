import type { AgentWorkloadListResponse } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import type { RecentActivityEntry } from './recent-activity.js';
import type { CountByPriority, CountByStatus } from './ticket-counts.js';
import type { TicketCountByDay } from './ticket-trend.js';

export const STATS_REPOSITORY = Symbol('StatsRepository');

/** Every method that takes a user counts only the tickets in that user's statistics scope. */
export interface StatsRepository {
  countByStatus(user: CurrentUser): Promise<CountByStatus>;
  countByPriority(user: CurrentUser): Promise<CountByPriority>;
  countUnassignedActive(user: CurrentUser): Promise<number>;
  countCreatedPerDaySince(since: Date, user: CurrentUser): Promise<TicketCountByDay>;
  /** Each ticket that is still resolved counts once, on the day of its latest move to Resolved. */
  countResolvedPerDaySince(since: Date, user: CurrentUser): Promise<TicketCountByDay>;
  /** Newest first. */
  findRecentActivity(limit: number, user: CurrentUser): Promise<RecentActivityEntry[]>;
  /** Every support agent, also those without active tickets, ordered by name. */
  findAgentWorkload(): Promise<AgentWorkloadListResponse>;
}
