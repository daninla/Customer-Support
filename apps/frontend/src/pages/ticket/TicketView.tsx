import type { TicketResponse } from '@support-desk/shared';
import { EyeIcon, PencilIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { formatTicketNumber } from '@/entities/ticket/ticket-number';
import { useCommentDraft } from '@/features/add-comment/useCommentDraft';
import { DeleteTicketButton } from '@/features/delete-ticket/DeleteTicketButton';
import { useIsMobile } from '@/shared/lib/use-mobile';
import { Alert, AlertDescription } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { UnsavedChangesWarning } from '@/shared/ui/UnsavedChangesWarning';
import { TicketComments } from './TicketComments';
import { TicketHistory } from './TicketHistory';
import { TicketProperties } from './TicketProperties';

export function TicketView({ ticket }: { ticket: TicketResponse }) {
  const isPhone = useIsMobile();
  const [shownTabOnPhone, setShownTabOnPhone] = useState('comments');
  const { canEdit, canDelete } = ticket.permissions;
  const commentDraft = useCommentDraft(ticket);

  const header = (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <span className="text-muted-foreground tabular-nums">
          {formatTicketNumber(ticket.number)}
        </span>
        <h2 className="text-xl font-semibold wrap-anywhere">{ticket.title}</h2>
      </div>
      <div className="flex gap-2">
        {canEdit && (
          <Button asChild variant="outline">
            <Link to={`/tickets/${ticket.id}/edit`}>
              <PencilIcon aria-hidden />
              Edit ticket
            </Link>
          </Button>
        )}
        {canDelete && <DeleteTicketButton ticket={ticket} onDeleted={commentDraft.abandon} />}
      </div>
    </div>
  );
  const readOnlyNotice = !canEdit && (
    <Alert>
      <EyeIcon />
      <AlertDescription>
        This ticket is not assigned to you, so you can read it but not change it.
      </AlertDescription>
    </Alert>
  );
  const description = <p className="wrap-anywhere whitespace-pre-wrap">{ticket.description}</p>;

  // Both layouts end with it: the draft is at risk in either.
  const leaveWarning = <UnsavedChangesWarning hasUnsavedChanges={commentDraft.hasUnsentText} />;

  if (isPhone) {
    return (
      <div className="flex flex-col gap-4">
        {header}
        {readOnlyNotice}
        {description}
        <TicketProperties ticket={ticket} />
        <Tabs value={shownTabOnPhone} onValueChange={setShownTabOnPhone}>
          <TabsList>
            <TabsTrigger value="comments">Comments</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="comments">
            <TicketComments ticket={ticket} draft={commentDraft} />
          </TabsContent>
          <TabsContent value="history">
            <TicketHistory ticketId={ticket.id} />
          </TabsContent>
        </Tabs>
        {leaveWarning}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {header}
      {readOnlyNotice}
      <div className="grid items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          {description}
          <TicketComments ticket={ticket} draft={commentDraft} />
        </div>
        <div className="flex flex-col gap-6">
          <TicketProperties ticket={ticket} />
          <TicketHistory ticketId={ticket.id} />
        </div>
      </div>
      {leaveWarning}
    </div>
  );
}
