import type { TicketResponse } from '@support-desk/shared';
import { LockIcon } from 'lucide-react';
import { CommentList } from '@/entities/comment/CommentList';
import { AddCommentForm } from '@/features/add-comment/AddCommentForm';
import type { CommentDraft } from '@/features/add-comment/useCommentDraft';
import { ReopenTicketButton } from '@/features/change-ticket-status/ReopenTicketButton';
import { useTicketComments } from '@/services/comment.service';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { LoadedSection } from '@/shared/ui/LoadedSection';

interface TicketCommentsProps {
  ticket: TicketResponse;
  draft: CommentDraft;
}

export function TicketComments({ ticket, draft }: TicketCommentsProps) {
  const comments = useTicketComments(ticket.id);
  // Somebody who may not edit the ticket is told so at the top of the page instead.
  const isWaitingForReopening =
    ticket.status === 'RESOLVED' && ticket.permissions.canEdit && !ticket.permissions.canComment;

  return (
    <section aria-label="Comments" className="flex flex-col gap-3">
      <h3 className="text-base font-semibold">Comments</h3>
      <LoadedSection name="comments" query={comments} emptyText="No comments yet.">
        {(loadedComments) => <CommentList comments={loadedComments} />}
      </LoadedSection>
      {isWaitingForReopening && (
        <Alert>
          <LockIcon />
          <AlertDescription className="flex flex-col items-start gap-2">
            This ticket is resolved, so it does not accept new comments. Reopen it to continue the
            conversation.
            <ReopenTicketButton ticket={ticket} />
          </AlertDescription>
        </Alert>
      )}
      <AddCommentForm ticket={ticket} draft={draft} />
    </section>
  );
}
