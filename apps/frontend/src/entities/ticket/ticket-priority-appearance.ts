import type { TicketPriority } from '@support-desk/shared';
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, OctagonAlertIcon } from 'lucide-react';

export const TICKET_PRIORITY_APPEARANCE = {
  LOW: { label: 'Low', Icon: ArrowDownIcon, colorClass: 'text-muted-foreground' },
  MEDIUM: { label: 'Medium', Icon: MinusIcon, colorClass: 'text-muted-foreground' },
  HIGH: { label: 'High', Icon: ArrowUpIcon, colorClass: 'text-priority-high' },
  URGENT: { label: 'Urgent', Icon: OctagonAlertIcon, colorClass: 'text-priority-urgent' },
} satisfies Record<TicketPriority, object>;
