import type { TicketResponse } from '@support-desk/shared';
import { TriangleAlertIcon } from 'lucide-react';
import { ApiError, describeFailure } from '@/shared/api/api-error';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/ui/field';
import { Textarea } from '@/shared/ui/textarea';
import type { CommentDraft } from './useCommentDraft';

interface AddCommentFormProps {
  ticket: TicketResponse;
  draft: CommentDraft;
}

export function AddCommentForm({ ticket, draft }: AddCommentFormProps) {
  const { form, sendComment, isSending, sendingFailure } = draft;
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = form;

  if (!ticket.permissions.canComment) return null;

  const isShownNextToField =
    sendingFailure instanceof ApiError && sendingFailure.fieldErrors.length > 0;

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(sendComment)(event)}>
      <FieldGroup className="gap-2">
        {sendingFailure && !isShownNextToField && (
          <Alert variant="destructive">
            <TriangleAlertIcon />
            <AlertDescription>{describeFailure(sendingFailure)}</AlertDescription>
          </Alert>
        )}
        <Field data-invalid={Boolean(errors.body)}>
          <FieldLabel htmlFor="comment">Comment</FieldLabel>
          <Textarea
            id="comment"
            aria-invalid={Boolean(errors.body)}
            // The box is emptied after saving, so anything typed meanwhile would be lost.
            readOnly={isSending}
            {...register('body')}
          />
          <FieldError errors={[errors.body]} />
        </Field>
        <Button type="submit" className="self-end" disabled={isSending}>
          Add comment
        </Button>
      </FieldGroup>
    </form>
  );
}
