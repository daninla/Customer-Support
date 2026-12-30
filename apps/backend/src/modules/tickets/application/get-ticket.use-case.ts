import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { TicketNotFoundError } from '../domain/ticket.errors.js';
import { TICKET_REPOSITORY, type TicketRepository } from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';

@Injectable()
export class GetTicketUseCase {
  constructor(@Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository) {}

  async execute(ticketId: string, currentUser: CurrentUser): Promise<Ticket> {
    const ticket = await this.ticketRepository.findVisibleToUser(ticketId, currentUser);
    if (!ticket) throw new TicketNotFoundError();
    return ticket;
  }
}
