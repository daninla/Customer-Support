import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { TICKET_REPOSITORY, type TicketRepository } from '../domain/ticket.repository.js';

@Injectable()
export class DeleteTicketUseCase {
  constructor(@Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository) {}

  execute(ticketId: string, currentUser: CurrentUser): Promise<void> {
    // Only Admins reach this route; `PrismaTicketRepository.changeLockedTicket` still checks the
    // permission, as it does for every change.
    return this.ticketRepository.delete(ticketId, currentUser);
  }
}
