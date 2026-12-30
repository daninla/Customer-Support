import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { USER_REPOSITORY, type UserRepository } from '../../users/domain/user.repository.js';
import { TICKET_REPOSITORY, type TicketRepository } from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';
import { findAssignableAgent } from './find-assignable-agent.js';

export interface AssignTicketCommand {
  ticketId: string;
  /** `null` leaves the ticket unassigned. */
  assigneeId: string | null;
  currentUser: CurrentUser;
}

@Injectable()
export class AssignTicketUseCase {
  constructor(
    @Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository,
    @Inject(USER_REPOSITORY) private readonly userRepository: UserRepository,
  ) {}

  async execute({ ticketId, assigneeId, currentUser }: AssignTicketCommand): Promise<Ticket> {
    const newAssignee = assigneeId
      ? await findAssignableAgent(this.userRepository, assigneeId)
      : null;

    // Only Admins reach this route; `PrismaTicketRepository.changeLockedTicket` still checks the
    // permission, as it does for every change.
    return this.ticketRepository.assignAndLogActivity({
      ticketId,
      newAssignee,
      changedBy: currentUser,
    });
  }
}
