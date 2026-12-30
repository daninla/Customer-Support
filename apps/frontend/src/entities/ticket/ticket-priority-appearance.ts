import type { TicketPriority } from '@support-desk/shared';
import { ArrowDownIcon, ArrowUpIcon, MinusIcon, OctagonAlertIcon } from 'lucide-react';

export const TICKET_PRIORITY_APPEARANCE = {
  LOW: {
    label: 'Low',
    Icon: ArrowDownIcon,
    colorClass: 'text-muted-foreground',
    chartColor: 'var(--muted-foreground)',
  },
  MEDIUM: {
    label: 'Medium',
    Icon: MinusIcon,
    colorClass: 'text-muted-foreground',
    chartColor: 'var(--muted-foreground)',
  },
  HIGH: {
    label: 'High',
    Icon: ArrowUpIcon,
    colorClass: 'text-priority-high',
    chartColor: 'var(--priority-high)',
  },
  URGENT: {
    label: 'Urgent',
    Icon: OctagonAlertIcon,
    colorClass: 'text-priority-urgent',
    chartColor: 'var(--priority-urgent)',
  },
} satisfies Record<TicketPriority, object>;
