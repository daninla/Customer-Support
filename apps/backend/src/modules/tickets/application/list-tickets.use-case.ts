import { Inject, Injectable } from '@nestjs/common';
import type { ListTicketsQuery } from '@support-desk/shared';
import { TICKET_REPOSITORY, type TicketRepository } from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';

@Injectable()
export class ListTicketsUseCase {
  constructor(@Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository) {}

  execute(query: ListTicketsQuery): Promise<{ tickets: Ticket[]; totalCount: number }> {
    return this.ticketRepository.findPage(query);
  }
}
