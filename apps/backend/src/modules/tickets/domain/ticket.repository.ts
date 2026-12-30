import type { ListTicketsQuery, TicketStatus, UserReference } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import type { Ticket, TicketDetails } from './ticket.js';

export const TICKET_REPOSITORY = Symbol('TicketRepository');

export interface NewTicket extends TicketDetails {
  assigneeId: string | null;
}

export interface TicketDetailsChange {
  ticketId: string;
  requestedDetails: Partial<TicketDetails>;
  changedBy: CurrentUser;
}

export interface TicketStatusChange {
  ticketId: string;
  previousStatus: TicketStatus;
  newStatus: TicketStatus;
  changedBy: CurrentUser;
}

export interface TicketAssignment {
  ticketId: string;
  newAssignee: UserReference | null;
  changedBy: CurrentUser;
}

/**
 * Every change locks the ticket, throws `TicketNotFoundError` when the user may not see it,
 * and saves its activity entries together with the change. A change to the value the ticket
 * already has saves nothing.
 */
export interface TicketRepository {
  findPageVisibleToUser(
    query: ListTicketsQuery,
    user: CurrentUser,
  ): Promise<{ tickets: Ticket[]; totalCount: number }>;
  findVisibleToUser(ticketId: string, user: CurrentUser): Promise<Ticket | null>;
  createAndLogActivity(newTicket: NewTicket, createdBy: CurrentUser): Promise<Ticket>;
  updateDetailsAndLogActivity(change: TicketDetailsChange): Promise<Ticket>;
  /** Throws `TicketChangedMeanwhileError` when the status is no longer `previousStatus`. */
  changeStatusAndLogActivity(change: TicketStatusChange): Promise<Ticket>;
  assignAndLogActivity(assignment: TicketAssignment): Promise<Ticket>;
  /** Comments and activity of the ticket are deleted with it. */
  delete(ticketId: string, deletedBy: CurrentUser): Promise<void>;
}
