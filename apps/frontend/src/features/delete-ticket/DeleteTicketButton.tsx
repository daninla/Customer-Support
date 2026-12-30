import type { TicketResponse } from '@support-desk/shared';
import { Trash2Icon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { formatTicketNumber } from '@/entities/ticket/ticket-number';
import { useDeleteTicket } from '@/services/ticket.service';
import { showFailure } from '@/shared/lib/show-failure';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/shared/ui/alert-dialog';
import { Button } from '@/shared/ui/button';

interface DeleteTicketButtonProps {
  ticket: TicketResponse;
  /** Called before leaving, so that the page can drop what would make it ask to stay. */
  onDeleted: () => void;
}

export function DeleteTicketButton({ ticket, onDeleted }: DeleteTicketButtonProps) {
  const { mutateAsync: deleteTicket, isPending, forgetDeletedTicket } = useDeleteTicket(ticket.id);
  const navigate = useNavigate();
  const ticketNumber = formatTicketNumber(ticket.number);

  const deleteAndLeave = async () => {
    await deleteTicket();
    onDeleted();
    await navigate('/tickets', { replace: true });
    forgetDeletedTicket();
    toast.success(`Ticket ${ticketNumber} deleted`);
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" disabled={isPending}>
          <Trash2Icon aria-hidden />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this ticket?</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {ticketNumber} “{ticket.title}” will be permanently deleted, together with its comments
            and history. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep ticket</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => void deleteAndLeave().catch(showFailure)}
          >
            Delete ticket
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
