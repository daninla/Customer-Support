import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { TicketsModule } from '../tickets/tickets.module.js';
import { ListTicketActivityUseCase } from './application/list-ticket-activity.use-case.js';
import { ACTIVITY_REPOSITORY } from './domain/activity.repository.js';
import { PrismaActivityRepository } from './infrastructure/prisma-activity.repository.js';
import { ActivityController } from './presentation/activity.controller.js';

@Module({
  imports: [DatabaseModule, TicketsModule],
  controllers: [ActivityController],
  providers: [
    ListTicketActivityUseCase,
    { provide: ACTIVITY_REPOSITORY, useClass: PrismaActivityRepository },
  ],
})
export class ActivityModule {}
