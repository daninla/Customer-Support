import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { USER_REPOSITORY, type UserRepository } from '../../users/domain/user.repository.js';
import { canAssignTickets, chooseAssigneeIdForNewTicket } from '../domain/ticket-permissions.js';
import { TICKET_REPOSITORY, type TicketRepository } from '../domain/ticket.repository.js';
import type { Ticket, TicketDetails } from '../domain/ticket.js';
import { findAssignableAgent } from './find-assignable-agent.js';

export interface CreateTicketCommand {
  details: TicketDetails;
  requestedAssigneeId: string | undefined;
  currentUser: CurrentUser;
}

@Injectable()
export class CreateTicketUseCase {
  constructor(
    @Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async execute({
    details,
    requestedAssigneeId,
    currentUser,
  }: CreateTicketCommand): Promise<Ticket> {
    const assigneeId = chooseAssigneeIdForNewTicket(requestedAssigneeId, currentUser);
    // An agent is assigned to themselves; only somebody chosen by an Admin needs checking.
    if (assigneeId && canAssignTickets(currentUser)) {
      await findAssignableAgent(this.userRepository, assigneeId);
    }

    return this.ticketRepository.createAndLogActivity({ ...details, assigneeId }, currentUser);
  }
}
