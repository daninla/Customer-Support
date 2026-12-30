import type { CurrentUser } from '../common/domain/current-user.js';
import type { Prisma } from '../generated/client.js';
import { getTicketVisibility } from '../modules/tickets/domain/ticket-permissions.js';

/** The visibility rule of the tickets domain, written as a Prisma filter. */
export function onlyTicketsVisibleTo(user: CurrentUser): Prisma.TicketWhereInput {
  const visibility = getTicketVisibility(user);
  return visibility.scope === 'ALL_TICKETS' ? {} : { assigneeId: visibility.assigneeId };
}
