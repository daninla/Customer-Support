import { zodResolver } from '@hookform/resolvers/zod';
import {
  createCommentRequestSchema,
  MAXIMUM_COMMENT_LENGTH,
  type CreateCommentRequest,
  type TicketResponse,
} from '@support-desk/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useAddComment } from '@/services/comment.service';
import { ApiError, describeFailure } from '@/shared/api/api-error';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field';
import { Textarea } from '@/shared/ui/textarea';

/**
 * Stays mounted while the ticket takes no comments, so that a draft survives when somebody
 * resolves the ticket while it is being written.
 */
export function AddCommentForm({ ticket }: { ticket: TicketResponse }) {
  const { mutate: addComment, isPending, error, reset: forgetFailure } = useAddComment(ticket.id);
  const {
    register,
    handleSubmit,
    setError,
    reset: emptyForm,
    formState: { errors },
  } = useForm<CreateCommentRequest>({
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

  if (!ticket.permissions.canComment) return null;

  const sendComment = (newComment: CreateCommentRequest) => {
    forgetFailure();
    addComment(newComment, {
      onSuccess: () => emptyForm(),
      onError: (failure) => {
        if (!(failure instanceof ApiError)) return;
        for (const { message } of failure.fieldErrors) setError('body', { message });
      },
    });
  };
  const isShownNextToField = error instanceof ApiError && error.fieldErrors.length > 0;

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(sendComment)(event)}>
      <FieldGroup className="gap-2">
        {error && !isShownNextToField && (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertDescription>{describeFailure(error)}</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={Boolean(errors.body)}>
          <FieldLabel htmlFor="comment">Comment</FieldLabel>
          <Textarea id="comment" aria-invalid={Boolean(errors.body)} {...register('body')} />
          <FieldError errors={[errors.body]} />
        </Field>
        <Button type="submit" className="self-end" disabled={isPending}>
          Add comment
        </Button>
      </FieldGroup>
    </form>
  );
}
