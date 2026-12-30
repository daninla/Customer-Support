import { Inject, Injectable } from '@nestjs/common';
import {
  TICKET_REPOSITORY,
  type TicketDetailsChange,
  type TicketRepository,
} from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';

@Injectable()
export class UpdateTicketDetailsUseCase {
  constructor(@Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository) {}

  execute(change: TicketDetailsChange): Promise<Ticket> {
    // Permission is checked in `PrismaTicketRepository.changeLockedTicket`, inside the
    // transaction: checked here, the assignee could still change before the save.
    return this.ticketRepository.updateDetailsAndLogActivity(change);
  }
}
