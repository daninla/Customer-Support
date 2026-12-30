import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { UsersModule } from '../users/users.module.js';
import { AssignTicketUseCase } from './application/assign-ticket.use-case.js';
import { ChangeTicketStatusUseCase } from './application/change-ticket-status.use-case.js';
import { CreateTicketUseCase } from './application/create-ticket.use-case.js';
import { DeleteTicketUseCase } from './application/delete-ticket.use-case.js';
import { GetTicketUseCase } from './application/get-ticket.use-case.js';
import { ListTicketsUseCase } from './application/list-tickets.use-case.js';
import { UpdateTicketDetailsUseCase } from './application/update-ticket-details.use-case.js';
import { TICKET_REPOSITORY } from './domain/ticket.repository.js';
import { PrismaTicketRepository } from './infrastructure/prisma-ticket.repository.js';
import { TicketsController } from './presentation/tickets.controller.js';

@Module({
  imports: [DatabaseModule, UsersModule],
  controllers: [TicketsController],
  providers: [
    ListTicketsUseCase,
    GetTicketUseCase,
    CreateTicketUseCase,
    UpdateTicketDetailsUseCase,
    ChangeTicketStatusUseCase,
    AssignTicketUseCase,
    DeleteTicketUseCase,
    { provide: TICKET_REPOSITORY, useClass: PrismaTicketRepository },
  ],
  exports: [TICKET_REPOSITORY],
})
export class TicketsModule {}
