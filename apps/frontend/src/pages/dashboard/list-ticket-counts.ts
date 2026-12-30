import type { StatsSummaryResponse, TicketStatus } from '@support-desk/shared';
import type { TicketCount } from '@/entities/ticket/TicketCountCards';
import { TICKET_VALUE_NAMES } from '@/entities/ticket/ticket-value-names';
import {
  DEFAULT_TICKET_LIST_URL_STATE,
  writeTicketListUrlState,
  type TicketListUrlState,
} from '@/features/ticket-filters/ticket-list-search-params';

/** The statuses in which somebody still has to work on a ticket. */
const ACTIVE_STATUSES: TicketStatus[] = ['OPEN', 'IN_PROGRESS'];

// An agent's list opens on "My tickets" by default, which is what their numbers cover.
function ticketListAddress(filters: Partial<TicketListUrlState> = {}): string {
  const search = writeTicketListUrlState({
    ...DEFAULT_TICKET_LIST_URL_STATE,
    ...filters,
  }).toString();
  return search ? `/tickets?${search}` : '/tickets';
}

export function listTicketCounts(summary: StatsSummaryResponse): TicketCount[] {
  const countOfStatus = (status: TicketStatus, ticketCount: number): TicketCount => ({
    label: TICKET_VALUE_NAMES.status[status],
    ticketCount,
    listAddress: ticketListAddress({ status: [status] }),
  });

  return [
    { label: 'Total', ticketCount: summary.totalCount, listAddress: ticketListAddress() },
    countOfStatus('OPEN', summary.openCount),
    countOfStatus('IN_PROGRESS', summary.inProgressCount),
    countOfStatus('RESOLVED', summary.resolvedCount),
    summary.role === 'ADMIN'
      ? {
          label: 'Unassigned',
          ticketCount: summary.unassignedCount,
          listAddress: ticketListAddress({ assigneeId: 'unassigned', status: ACTIVE_STATUSES }),
        }
      : {
          label: 'Assigned to me',
          ticketCount: summary.assignedToMeCount,
          listAddress: ticketListAddress({ status: ACTIVE_STATUSES }),
        },
  ];
}
