import type { TicketStatus, UserRole } from '@support-desk/shared';
import { ActionNotAllowedError } from '../../../common/domain/access.errors.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { AssigneeIsNotAgentError, TicketResolvedError } from './ticket.errors.js';
import type { Ticket } from './ticket.js';

/** Which tickets a user may see. Every repository that filters tickets builds its query from this. */
export type TicketVisibility =
  { scope: 'ALL_TICKETS' } | { scope: 'ASSIGNED_TO'; assigneeId: string };

export function getTicketVisibility(user: CurrentUser): TicketVisibility {
  if (user.role === 'ADMIN') return { scope: 'ALL_TICKETS' };
  return { scope: 'ASSIGNED_TO', assigneeId: user.id };
}

export function canSeeTicket(ticket: Ticket, user: CurrentUser): boolean {
  const visibility = getTicketVisibility(user);
  return visibility.scope === 'ALL_TICKETS' || ticket.assignee?.id === visibility.assigneeId;
}

/** Covers details, priority and status: whoever sees a ticket may edit it. */
export function canEditTicket(ticket: Ticket, user: CurrentUser): boolean {
  return canSeeTicket(ticket, user);
}

export function canAssignTickets(user: CurrentUser): boolean {
  return user.role === 'ADMIN';
}

export function canDeleteTickets(user: CurrentUser): boolean {
  return user.role === 'ADMIN';
}

export function doesStatusAcceptComments(status: TicketStatus): boolean {
  return status !== 'RESOLVED';
}

export function ensureStatusAcceptsComments(status: TicketStatus): void {
  if (!doesStatusAcceptComments(status)) throw new TicketResolvedError();
}

export function canCommentOnTicket(ticket: Ticket, user: CurrentUser): boolean {
  return canSeeTicket(ticket, user) && doesStatusAcceptComments(ticket.status);
}

/** An agent always becomes the assignee of the ticket they create; an Admin chooses. */
export function chooseAssigneeIdForNewTicket(
  requestedAssigneeId: string | undefined,
  creator: CurrentUser,
): string | null {
  if (canAssignTickets(creator)) return requestedAssigneeId ?? null;
  if (requestedAssigneeId !== undefined && requestedAssigneeId !== creator.id) {
    throw new ActionNotAllowedError();
  }
  return creator.id;
}

export function ensureRoleCanBeAssigned(role: UserRole): void {
  if (role !== 'SUPPORT_AGENT') throw new AssigneeIsNotAgentError();
}
