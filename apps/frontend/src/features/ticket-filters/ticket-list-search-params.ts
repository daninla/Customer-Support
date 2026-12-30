import {
  MAXIMUM_SEARCH_LENGTH,
  sortDirectionSchema,
  ticketPrioritySchema,
  ticketSortFieldSchema,
  ticketStatusSchema,
} from '@support-desk/shared';
import { z } from 'zod';
import type { TicketListFilters } from '@/services/ticket.service';

export const DEFAULT_TICKET_LIST_FILTERS: TicketListFilters = {
  status: [],
  search: '',
  sortBy: 'createdAt',
  sortDirection: 'desc',
  page: 1,
};

// Every field falls back on its own, so one broken value in a link does not lose the others.
const searchParamsSchema = z.object({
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
  sortBy: ticketSortFieldSchema.catch(DEFAULT_TICKET_LIST_FILTERS.sortBy),
  sortDirection: sortDirectionSchema.catch(DEFAULT_TICKET_LIST_FILTERS.sortDirection),
  page: z.coerce.number().int().min(1).catch(DEFAULT_TICKET_LIST_FILTERS.page),
});

export function readTicketListFilters(searchParams: URLSearchParams): TicketListFilters {
  return searchParamsSchema.parse(Object.fromEntries(searchParams));
}

/** Leaves defaults out, so that a plain list has a plain address. */
export function writeTicketListFilters(filters: TicketListFilters): URLSearchParams {
  const searchParams = new URLSearchParams();

  for (const [name, value] of Object.entries(filters)) {
    const text = String(value ?? '');
    const defaultText = String(DEFAULT_TICKET_LIST_FILTERS[name as keyof TicketListFilters] ?? '');
    if (text !== defaultText) searchParams.set(name, text);
  }

  return searchParams;
}
