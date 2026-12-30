import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import {
  createCommentRequestSchema,
  ticketIdParamsSchema,
  type CommentResponse,
  type CreateCommentRequest,
} from '@support-desk/shared';
import { SignedInUser } from '../../../common/current-user.decorator.js';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { ZodValidationPipe } from '../../../common/zod-validation.pipe.js';
import { AddCommentUseCase } from '../application/add-comment.use-case.js';
import { ListCommentsUseCase } from '../application/list-comments.use-case.js';
import { toCommentResponse } from './comment-response.mapper.js';

interface TicketIdParams {
  ticketId: string;
}

const ticketIdParams = new ZodValidationPipe(ticketIdParamsSchema);

@Controller('tickets/:ticketId/comments')
export class CommentsController {
  constructor(
    private readonly listCommentsUseCase: ListCommentsUseCase,
    private readonly addCommentUseCase: AddCommentUseCase,
  ) {}

  @Get()
  async listComments(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<CommentResponse[]> {
    const comments = await this.listCommentsUseCase.execute(ticketId, currentUser);
    return comments.map(toCommentResponse);
  }

  @Post()
  async addComment(
    @Param(ticketIdParams) { ticketId }: TicketIdParams,
    @Body(new ZodValidationPipe(createCommentRequestSchema)) { body }: CreateCommentRequest,
    @SignedInUser() currentUser: CurrentUser,
  ): Promise<CommentResponse> {
    const comment = await this.addCommentUseCase.execute({ ticketId, body, author: currentUser });
    return toCommentResponse(comment);
  }
}
