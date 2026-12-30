import { z } from 'zod';
import { textSchema } from './text.js';
import { userReferenceSchema } from './user.js';

export const MAXIMUM_COMMENT_LENGTH = 5_000;

export const commentSchema = z.object({
  id: z.uuid(),
  body: z.string(),
  author: userReferenceSchema,
  createdAt: z.iso.datetime(),
});

export const commentListSchema = z.array(commentSchema);

export const createCommentRequestSchema = z.object({
  body: textSchema.trim().min(1).max(MAXIMUM_COMMENT_LENGTH),
});

export type CommentResponse = z.infer<typeof commentSchema>;
export type CreateCommentRequest = z.infer<typeof createCommentRequestSchema>;
