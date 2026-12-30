import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { TicketNotFoundError } from '../../tickets/domain/ticket.errors.js';
import {
  TICKET_REPOSITORY,
  type TicketRepository,
} from '../../tickets/domain/ticket.repository.js';
import type { ActivityEntry } from '../domain/activity-entry.js';
import { ACTIVITY_REPOSITORY, type ActivityRepository } from '../domain/activity.repository.js';

@Injectable()
export class ListTicketActivityUseCase {
  constructor(
    @Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository,
    @Inject(ACTIVITY_REPOSITORY) private readonly activityRepository: ActivityRepository,
  ) {}

  async execute(ticketId: string, currentUser: CurrentUser): Promise<ActivityEntry[]> {
    const ticket = await this.ticketRepository.findVisibleToUser(ticketId, currentUser);
    if (!ticket) throw new TicketNotFoundError();
    return this.activityRepository.findAllOfTicket(ticketId);
  }
}
