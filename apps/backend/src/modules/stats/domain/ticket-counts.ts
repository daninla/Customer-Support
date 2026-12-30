import type {
  StatsSummaryResponse,
  TicketPriority,
  TicketStatus,
  UserRole,
} from '@support-desk/shared';

/** A ticket is active while somebody still has to work on it. */
export const ACTIVE_STATUSES: readonly TicketStatus[] = ['OPEN', 'IN_PROGRESS'];

export type CountByStatus = Record<TicketStatus, number>;
export type CountByPriority = Record<TicketPriority, number>;

/**
 * The numbers for the dashboard cards. All counts cover the tickets the user may see, so for
 * an agent the active ones are exactly those "assigned to me".
 */
export function summarizeTicketCounts(
  countByStatus: CountByStatus,
  unassignedActiveCount: number,
  role: UserRole,
): StatsSummaryResponse {
  const sharedCounts = {
    totalCount: Object.values(countByStatus).reduce((total, count) => total + count, 0),
    openCount: countByStatus.OPEN,
    inProgressCount: countByStatus.IN_PROGRESS,
    resolvedCount: countByStatus.RESOLVED,
  };
  if (role === 'ADMIN') {
    return { role, ...sharedCounts, unassignedCount: unassignedActiveCount };
  }
  const assignedToMeCount = ACTIVE_STATUSES.reduce(
    (total, status) => total + countByStatus[status],
    0,
  );
  return { role, ...sharedCounts, assignedToMeCount };
}
