import {
  MAXIMUM_SEARCH_LENGTH,
  sortDirectionSchema,
  ticketPrioritySchema,
  ticketSortFieldSchema,
  ticketStatusSchema,
} from '@support-desk/shared';
import { z } from 'zod';
import type { TicketListFilters } from '@/services/ticket.service';

/** An agent's two tabs on the tickets page. Admins have none. */
export type TicketOwnerTab = 'mine' | 'all';

export type TicketListView = 'table' | 'board';

/** What the address of the tickets page remembers. The API knows nothing about tabs or views. */
export interface TicketListUrlState extends TicketListFilters {
  tab: TicketOwnerTab;
  view: TicketListView;
}

export const DEFAULT_TICKET_LIST_URL_STATE: TicketListUrlState = {
  tab: 'mine',
  view: 'table',
  status: [],
  search: '',
  sortBy: 'createdAt',
  sortDirection: 'desc',
  page: 1,
};

// Every field falls back on its own, so one broken value in a link does not lose the others.
const searchParamsSchema = z.object({
  tab: z.enum(['mine', 'all']).catch('mine'),
  view: z.enum(['table', 'board']).catch('table'),
  status: z
    .string()
    .transform((statuses) =>
      ticketStatusSchema.options.filter((status) => statuses.split(',').includes(status)),
    )
    .catch([]),
  priority: ticketPrioritySchema.optional().catch(undefined),
  assigneeId: z
    .union([z.literal('unassigned'), z.uuid()])
    .optional()
    .catch(undefined),
  search: z
    .string()
    .transform((searchText) => searchText.slice(0, MAXIMUM_SEARCH_LENGTH))
    .catch(''),
  sortBy: ticketSortFieldSchema.catch(DEFAULT_TICKET_LIST_URL_STATE.sortBy),
  sortDirection: sortDirectionSchema.catch(DEFAULT_TICKET_LIST_URL_STATE.sortDirection),
  page: z.coerce.number().int().min(1).catch(DEFAULT_TICKET_LIST_URL_STATE.page),
});

export function readTicketListUrlState(searchParams: URLSearchParams): TicketListUrlState {
  return searchParamsSchema.parse(Object.fromEntries(searchParams));
}

/** Leaves defaults out, so that a plain list has a plain address. */
export function writeTicketListUrlState(urlState: TicketListUrlState): URLSearchParams {
  const searchParams = new URLSearchParams();

  for (const [name, value] of Object.entries(urlState)) {
    const text = String(value ?? '');
    const defaultText = String(
      DEFAULT_TICKET_LIST_URL_STATE[name as keyof TicketListUrlState] ?? '',
    );
    if (text !== defaultText) searchParams.set(name, text);
  }

  return searchParams;
}
