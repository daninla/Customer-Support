import type { TicketResponse } from '@support-desk/shared';
import type { ReactNode } from 'react';
import { AssigneeSelect } from '@/features/assign-ticket/AssigneeSelect';
import { TicketPrioritySelect } from '@/features/change-ticket-priority/TicketPrioritySelect';
import { TicketStatusSelect } from '@/features/change-ticket-status/TicketStatusSelect';
import { formatDateAndTime } from '@/shared/lib/format-date';

function Property({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid min-h-8 grid-cols-[5rem_minmax(0,1fr)] items-center gap-2">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}

export function TicketProperties({ ticket }: { ticket: TicketResponse }) {
  return (
    <section aria-label="Details" className="rounded-lg border p-3">
      <dl className="flex flex-col gap-2">
        <Property name="Status">
          <TicketStatusSelect ticket={ticket} />
        </Property>
        <Property name="Priority">
          <TicketPrioritySelect ticket={ticket} />
        </Property>
        <Property name="Assignee">
          {ticket.permissions.canAssign ? (
            <AssigneeSelect ticket={ticket} />
          ) : (
            (ticket.assignee?.name ?? 'Unassigned')
          )}
        </Property>
        <Property name="Customer">
          <div>{ticket.customerName}</div>
          <a
            href={`mailto:${ticket.customerEmail}`}
            className="rounded-sm text-muted-foreground underline underline-offset-4 outline-ring focus-visible:outline-2"
          >
            {ticket.customerEmail}
          </a>
        </Property>
        <Property name="Created">{formatDateAndTime(ticket.createdAt)}</Property>
        <Property name="Updated">{formatDateAndTime(ticket.updatedAt)}</Property>
      </dl>
    </section>
  );
}
