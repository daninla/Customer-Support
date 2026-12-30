import type { CommentResponse } from '@support-desk/shared';
import type { Comment } from '../domain/comment.js';

export function toCommentResponse(comment: Comment): CommentResponse {
  return {
    id: comment.id,
    body: comment.body,
    author: comment.author,
    createdAt: comment.createdAt.toISOString(),
  };
}
