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
    // Permission and status are checked by the repository, while the ticket is locked.
    return this.commentRepository.addAndLogActivity(newComment);
  }
}
