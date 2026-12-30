import type { TicketStatus } from '@support-desk/shared';
import { CircleCheckIcon, CircleDotIcon, CircleSlashIcon, LoaderCircleIcon } from 'lucide-react';

export const TICKET_STATUS_APPEARANCE = {
  OPEN: {
    label: 'Open',
    Icon: CircleDotIcon,
    colorClass: 'text-status-open',
    chartColor: 'var(--status-open)',
  },
  IN_PROGRESS: {
    label: 'In progress',
    Icon: LoaderCircleIcon,
    colorClass: 'text-status-in-progress',
    chartColor: 'var(--status-in-progress)',
  },
  RESOLVED: {
    label: 'Resolved',
    Icon: CircleCheckIcon,
    colorClass: 'text-status-resolved',
    chartColor: 'var(--status-resolved)',
  },
  CLOSED: {
    label: 'Closed',
    Icon: CircleSlashIcon,
    colorClass: 'text-status-closed',
    chartColor: 'var(--status-closed)',
  },
} satisfies Record<TicketStatus, object>;
