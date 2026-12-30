import { zodResolver } from '@hookform/resolvers/zod';
import {
  createCommentRequestSchema,
  MAXIMUM_COMMENT_LENGTH,
  type CreateCommentRequest,
  type TicketResponse,
} from '@support-desk/shared';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAddComment } from '@/services/comment.service';
import { ApiError } from '@/shared/api/api-error';

/**
 * The comment being written. The ticket page holds it above its layouts, so that switching
 * between the desktop and the phone layout does not lose it.
 */
export function useCommentDraft(ticket: TicketResponse) {
  const { mutate: addComment, isPending } = useAddComment(ticket.id);
  const form = useForm<CreateCommentRequest>({
    resolver: zodResolver(createCommentRequestSchema, {
      error: (issue) => {
        if (issue.code === 'too_small') return 'Write a comment first.';
        if (issue.code === 'too_big') {
          return `A comment can have at most ${MAXIMUM_COMMENT_LENGTH} characters.`;
        }
        return undefined;
      },
    }),
    defaultValues: { body: '' },
  });
  const [sendingFailure, setSendingFailure] = useState<Error>();

  // A ticket that takes no comments explains that itself, and after a reopen an old refusal
  // would no longer be true.
  if (sendingFailure && !ticket.permissions.canComment) setSendingFailure(undefined);

  // A ref, because emptying the form would draw the deleted ticket's page once more and load
  // its comments again.
  const isAbandoned = useRef(false);

  const sendComment = (newComment: CreateCommentRequest) => {
    setSendingFailure(undefined);
    addComment(newComment, {
      onSuccess: () => form.reset(),
      onError: (failure) => {
        setSendingFailure(failure);
        if (!(failure instanceof ApiError)) return;
        for (const { message } of failure.fieldErrors) form.setError('body', { message });
      },
    });
  };

  return {
    form,
    sendComment,
    isSending: isPending,
    sendingFailure,
    // Read when somebody leaves, not during a render, which may be older than the last key press.
    hasUnsentText: () => !isAbandoned.current && form.getValues('body').trim() !== '',
    abandon: () => {
      isAbandoned.current = true;
    },
  };
}

export type CommentDraft = ReturnType<typeof useCommentDraft>;
