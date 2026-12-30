import type { TicketResponse } from '@support-desk/shared';
import { RotateCcwIcon } from 'lucide-react';
import { useChangeTicketStatus } from '@/services/ticket.service';
import { showFailure } from '@/shared/lib/show-failure';
import { Button } from '@/shared/ui/button';

export function ReopenTicketButton({ ticket }: { ticket: TicketResponse }) {
  const { mutateAsync: changeTicketStatus, isPending } = useChangeTicketStatus(ticket.id);

  if (!ticket.allowedNextStatuses.includes('IN_PROGRESS')) return null;

  return (
    <Button
      variant="outline"
      disabled={isPending}
      onClick={() =>
        void changeTicketStatus({
          status: 'IN_PROGRESS',
          expectedCurrentStatus: ticket.status,
        }).catch(showFailure)
      }
    >
      <RotateCcwIcon aria-hidden />
      Reopen ticket
    </Button>
  );
}
