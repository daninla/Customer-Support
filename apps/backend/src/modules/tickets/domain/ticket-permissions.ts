import type { TicketStatus, UserRole } from '@support-desk/shared';
import { ActionNotAllowedError } from '../../../common/domain/access.errors.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { ValidationFailedError } from '../../../common/domain/validation-failed.error.js';
import { AssigneeIsNotAgentError, TicketResolvedError } from './ticket.errors.js';
import type { Ticket } from './ticket.js';

/**
 * Whose tickets the statistics of a user count. Reading is not limited by this: every user
 * reads every ticket. The statistics repository builds its query from this.
 */
export type StatisticsScope =
  { scope: 'ALL_TICKETS' } | { scope: 'ASSIGNED_TO'; assigneeId: string };

export function getStatisticsScope(user: CurrentUser): StatisticsScope {
  if (user.role === 'ADMIN') return { scope: 'ALL_TICKETS' };
  return { scope: 'ASSIGNED_TO', assigneeId: user.id };
}

/** Covers details, priority, status and comments: an Admin or the assignee. */
export function canEditTicket(ticket: Pick<Ticket, 'assignee'>, user: CurrentUser): boolean {
  return user.role === 'ADMIN' || ticket.assignee?.id === user.id;
}

export function ensureUserCanChangeTicket(
  ticket: Pick<Ticket, 'assignee'>,
  user: CurrentUser,
): void {
  if (!canEditTicket(ticket, user)) throw new ActionNotAllowedError();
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

export function canCommentOnTicket(
  ticket: Pick<Ticket, 'assignee' | 'status'>,
  user: CurrentUser,
): boolean {
  return canEditTicket(ticket, user) && doesStatusAcceptComments(ticket.status);
}

/** Every new ticket has an assignee: an agent always becomes it, an Admin has to choose one. */
export function chooseAssigneeIdForNewTicket(
  requestedAssigneeId: string | undefined,
  creator: CurrentUser,
): string {
  if (canAssignTickets(creator)) {
    if (requestedAssigneeId === undefined) {
      throw new ValidationFailedError([{ field: 'assigneeId', message: 'Choose an assignee.' }]);
    }
    return requestedAssigneeId;
  }
  if (requestedAssigneeId !== undefined && requestedAssigneeId !== creator.id) {
    throw new ActionNotAllowedError();
  }
  return creator.id;
}

export function ensureRoleCanBeAssigned(role: UserRole): void {
  if (role !== 'SUPPORT_AGENT') throw new AssigneeIsNotAgentError();
}
