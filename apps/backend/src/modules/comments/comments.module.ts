import { Module } from '@nestjs/common';
import { DatabaseModule } from '../../database/database.module.js';
import { TicketsModule } from '../tickets/tickets.module.js';
import { AddCommentUseCase } from './application/add-comment.use-case.js';
import { ListCommentsUseCase } from './application/list-comments.use-case.js';
import { COMMENT_REPOSITORY } from './domain/comment.repository.js';
import { PrismaCommentRepository } from './infrastructure/prisma-comment.repository.js';
import { CommentsController } from './presentation/comments.controller.js';

@Module({
  imports: [DatabaseModule, TicketsModule],
  controllers: [CommentsController],
  providers: [
    ListCommentsUseCase,
    AddCommentUseCase,
    { provide: COMMENT_REPOSITORY, useClass: PrismaCommentRepository },
  ],
})
export class CommentsModule {}
