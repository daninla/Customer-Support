import type { CurrentUser } from '../../../common/domain/current-user.js';
import { Prisma } from '../../../generated/client.js';
import { getStatisticsScope } from '../../tickets/domain/ticket-permissions.js';

/** The statistics scope rule of the tickets domain, written as a Prisma filter. */
export function onlyTicketsCountedFor(user: CurrentUser): Prisma.TicketWhereInput {
  const statisticsScope = getStatisticsScope(user);
  return statisticsScope.scope === 'ALL_TICKETS' ? {} : { assigneeId: statisticsScope.assigneeId };
}

/** The same rule for a raw query in which the `Ticket` table is called `ticket`. */
export function onlyTicketsCountedForInSql(user: CurrentUser): Prisma.Sql {
  const statisticsScope = getStatisticsScope(user);
  return statisticsScope.scope === 'ALL_TICKETS'
    ? Prisma.sql`TRUE`
    : Prisma.sql`ticket."assigneeId" = ${statisticsScope.assigneeId}::uuid`;
}
