import { Inject, Injectable } from '@nestjs/common';
import type { TicketStatus } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { ensureUserCanChangeTicket } from '../domain/ticket-permissions.js';
import { ensureStatusTransitionIsAllowed } from '../domain/ticket-status-transitions.js';
import { TicketChangedMeanwhileError, TicketNotFoundError } from '../domain/ticket.errors.js';
import { TICKET_REPOSITORY, type TicketRepository } from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';

export interface ChangeTicketStatusCommand {
  ticketId: string;
  requestedStatus: TicketStatus;
  /** The status the user was looking at when asking for the change. */
  expectedCurrentStatus: TicketStatus;
  currentUser: CurrentUser;
}

@Injectable()
export class ChangeTicketStatusUseCase {
  constructor(@Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository) {}

  async execute({
    ticketId,
    requestedStatus,
    expectedCurrentStatus,
    currentUser,
  }: ChangeTicketStatusCommand): Promise<Ticket> {
    const ticket = await this.ticketRepository.findById(ticketId);
    if (!ticket) throw new TicketNotFoundError();
    ensureUserCanChangeTicket(ticket, currentUser);
    // Asked before the stale check: the wanted status is already there, so nothing is wrong.
    if (ticket.status === requestedStatus) return ticket;
    if (ticket.status !== expectedCurrentStatus) throw new TicketChangedMeanwhileError(ticket);

    ensureStatusTransitionIsAllowed(ticket.status, requestedStatus, currentUser.role);

    // `PrismaTicketRepository.changeLockedTicket` checks the permission again: the assignee could
    // change between the read above and the lock.
    return this.ticketRepository.changeStatusAndLogActivity({
      ticketId,
      previousStatus: ticket.status,
      newStatus: requestedStatus,
      changedBy: currentUser,
    });
  }
}
