import type { TicketStatus } from '@support-desk/shared';
import { Badge } from '@/shared/ui/badge';
import { TICKET_STATUS_APPEARANCE } from './ticket-status-appearance';

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const { label, Icon, colorClass } = TICKET_STATUS_APPEARANCE[status];

  return (
    <Badge variant="outline" className={colorClass}>
      <Icon aria-hidden />
      {label}
    </Badge>
  );
}
