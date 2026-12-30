import { Injectable } from '@nestjs/common';
import { lockTicketRow } from '../../../database/lock-ticket-row.js';
import { PrismaService } from '../../../database/prisma.service.js';
import type { Prisma } from '../../../generated/client.js';
import {
  ensureStatusAcceptsComments,
  ensureUserCanChangeTicket,
} from '../../tickets/domain/ticket-permissions.js';
import { TicketNotFoundError } from '../../tickets/domain/ticket.errors.js';
import type { Comment } from '../domain/comment.js';
import type { CommentRepository, NewComment } from '../domain/comment.repository.js';

const COMMENT_FIELDS = {
  id: true,
  body: true,
  author: { select: { id: true, name: true } },
  createdAt: true,
} satisfies Prisma.CommentSelect;

@Injectable()
export class PrismaCommentRepository implements CommentRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAllOfTicket(ticketId: string): Promise<Comment[]> {
    return this.prisma.comment.findMany({
      where: { ticketId },
      select: COMMENT_FIELDS,
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
  }

  addAndLogActivity({ ticketId, body, author }: NewComment): Promise<Comment> {
    return this.prisma.$transaction(async (transaction) => {
      await lockTicketRow(transaction, ticketId);
      // Read after the lock, so that the assignee and status cannot change before the comment is saved.
      const lockedTicket = await transaction.ticket.findUnique({
        where: { id: ticketId },
        select: { status: true, assignee: { select: { id: true, name: true } } },
      });
      if (!lockedTicket) throw new TicketNotFoundError();
      ensureUserCanChangeTicket(lockedTicket, author);
      ensureStatusAcceptsComments(lockedTicket.status);

      const commentedAt = new Date();
      await transaction.activityEntry.create({
        data: { type: 'COMMENT_ADDED', ticketId, actorId: author.id, createdAt: commentedAt },
      });
      await transaction.ticket.update({
        where: { id: ticketId },
        data: { updatedAt: commentedAt },
        select: { id: true },
      });
      return transaction.comment.create({
        data: { body, ticketId, authorId: author.id, createdAt: commentedAt },
        select: COMMENT_FIELDS,
      });
    });
  }
}
