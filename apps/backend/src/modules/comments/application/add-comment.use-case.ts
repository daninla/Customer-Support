import { Inject, Injectable } from '@nestjs/common';
import type { Comment } from '../domain/comment.js';
import {
  COMMENT_REPOSITORY,
  type CommentRepository,
  type NewComment,
} from '../domain/comment.repository.js';

@Injectable()
export class AddCommentUseCase {
  constructor(@Inject(COMMENT_REPOSITORY) private readonly commentRepository: CommentRepository) {}

  execute(newComment: NewComment): Promise<Comment> {
    // Permission and status are checked in `PrismaCommentRepository.addAndLogActivity`, inside the
    // transaction: checked here, the assignee or status could still change before the save.
    return this.commentRepository.addAndLogActivity(newComment);
  }
}
