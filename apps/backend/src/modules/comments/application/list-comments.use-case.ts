import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { TicketNotFoundError } from '../../tickets/domain/ticket.errors.js';
import {
  TICKET_REPOSITORY,
  type TicketRepository,
} from '../../tickets/domain/ticket.repository.js';
import type { Comment } from '../domain/comment.js';
import { COMMENT_REPOSITORY, type CommentRepository } from '../domain/comment.repository.js';

@Injectable()
export class ListCommentsUseCase {
  constructor(
    @Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository,
    @Inject(COMMENT_REPOSITORY) private readonly commentRepository: CommentRepository,
  ) {}

  async execute(ticketId: string, currentUser: CurrentUser): Promise<Comment[]> {
    const ticket = await this.ticketRepository.findVisibleToUser(ticketId, currentUser);
    if (!ticket) throw new TicketNotFoundError();
    return this.commentRepository.findAllOfTicket(ticketId);
  }
}
