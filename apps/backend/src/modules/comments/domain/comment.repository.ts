import type { CurrentUser } from '../../../common/domain/current-user.js';
import type { Comment } from './comment.js';

export const COMMENT_REPOSITORY = Symbol('CommentRepository');

export interface NewComment {
  ticketId: string;
  body: string;
  author: CurrentUser;
}

export interface CommentRepository {
  /** Oldest first. The caller must already know that the ticket exists. */
  findAllOfTicket(ticketId: string): Promise<Comment[]>;
  /**
   * Locks the ticket, throws `TicketNotFoundError` when it does not exist,
   * `ActionNotAllowedError` when the author may not comment on it and
   * `TicketResolvedError` when it takes no comments. Saves the comment, its activity entry
   * and the new `updatedAt` of the ticket together.
   */
  addAndLogActivity(newComment: NewComment): Promise<Comment>;
}
