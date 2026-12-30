import type { TicketPriority } from '@support-desk/shared';
import { TICKET_PRIORITY_APPEARANCE } from './ticket-priority-appearance';

export function TicketPriorityLabel({ priority }: { priority: TicketPriority }) {
  const { label, Icon, colorClass } = TICKET_PRIORITY_APPEARANCE[priority];

  return (
    <span className={`inline-flex items-center gap-1 align-middle whitespace-nowrap ${colorClass}`}>
      <Icon className="size-3.5" aria-hidden />
      {label}
    </span>
  );
}
