import type { CurrentUser } from '../common/domain/current-user.js';
import type { Prisma } from '../generated/client.js';
import { getStatisticsScope } from '../modules/tickets/domain/ticket-permissions.js';

/** The statistics scope rule of the tickets domain, written as a Prisma filter. */
export function onlyTicketsCountedFor(user: CurrentUser): Prisma.TicketWhereInput {
  const statisticsScope = getStatisticsScope(user);
  return statisticsScope.scope === 'ALL_TICKETS' ? {} : { assigneeId: statisticsScope.assigneeId };
}
