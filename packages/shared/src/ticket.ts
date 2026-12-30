import { z } from 'zod';
import { emailSchema } from './email.js';
import { idSchema } from './id.js';
import { textSchema } from './text.js';
import { personNameSchema, userReferenceSchema } from './user.js';

export const ticketStatusSchema = z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']);
export const ticketPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);

export const MAXIMUM_TICKET_TITLE_LENGTH = 200;
export const MAXIMUM_TICKET_DESCRIPTION_LENGTH = 10_000;
export const MAXIMUM_SEARCH_LENGTH = 200;
export const DEFAULT_PAGE_SIZE = 20;
export const MAXIMUM_PAGE_SIZE = 100;

export const ticketSchema = z.object({
  id: z.uuid(),
  number: z.number().int(),
  title: z.string(),
  description: z.string(),
  status: ticketStatusSchema,
  priority: ticketPrioritySchema,
  customerName: z.string(),
  customerEmail: z.string(),
  assignee: userReferenceSchema.nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  allowedNextStatuses: z.array(ticketStatusSchema),
  permissions: z.object({
    canEdit: z.boolean(),
    canAssign: z.boolean(),
    canDelete: z.boolean(),
    canComment: z.boolean(),
  }),
});

/** A row of the ticket list: descriptions are long and no list shows them. */
export const ticketListItemSchema = ticketSchema.omit({ description: true });

export const ticketPageSchema = z.object({
  items: z.array(ticketListItemSchema),
  page: z.number().int(),
  pageSize: z.number().int(),
  totalItems: z.number().int(),
  totalPages: z.number().int(),
});

export const ticketIdParamsSchema = z.object({ ticketId: idSchema });

// No defaults here: a default would silently overwrite a field that a PATCH leaves out.
const editableTicketFieldsSchema = z.object({
  title: textSchema.trim().min(1).max(MAXIMUM_TICKET_TITLE_LENGTH),
  description: textSchema.trim().min(1).max(MAXIMUM_TICKET_DESCRIPTION_LENGTH),
  priority: ticketPrioritySchema,
  customerName: personNameSchema,
  customerEmail: emailSchema,
});

export const createTicketRequestSchema = editableTicketFieldsSchema.extend({
  priority: ticketPrioritySchema.default('MEDIUM'),
  assigneeId: idSchema.optional(),
});

export const updateTicketRequestSchema = editableTicketFieldsSchema
  .partial()
  .refine((changedFields) => Object.keys(changedFields).length > 0, 'Change at least one field.');

export const changeTicketStatusRequestSchema = z.object({
  status: ticketStatusSchema,
  /** The status the client was showing when the user asked for the change. */
  expectedCurrentStatus: ticketStatusSchema,
});

export const assignTicketRequestSchema = z.object({ assigneeId: idSchema.nullable() });

export const ticketSortFieldSchema = z.enum([
  'createdAt',
  'updatedAt',
  'priority',
  'status',
  'title',
]);
export const sortDirectionSchema = z.enum(['asc', 'desc']);

// Several statuses travel as one comma-separated value: `status=OPEN,IN_PROGRESS`.
const commaSeparatedStatusesSchema = z
  .string()
  .transform((statuses) => statuses.split(','))
  .pipe(z.array(ticketStatusSchema));

export const listTicketsQuerySchema = z.object({
  status: commaSeparatedStatusesSchema.optional(),
  priority: ticketPrioritySchema.optional(),
  assigneeId: z.union([z.literal('unassigned'), idSchema]).optional(),
  search: textSchema
    .trim()
    .max(MAXIMUM_SEARCH_LENGTH)
    .transform((searchText) => searchText || undefined)
    .optional(),
  sortBy: ticketSortFieldSchema.default('createdAt'),
  sortDirection: sortDirectionSchema.default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAXIMUM_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type TicketStatus = z.infer<typeof ticketStatusSchema>;
export type TicketPriority = z.infer<typeof ticketPrioritySchema>;
export type TicketResponse = z.infer<typeof ticketSchema>;
export type TicketListItemResponse = z.infer<typeof ticketListItemSchema>;
export type TicketPageResponse = z.infer<typeof ticketPageSchema>;
export type TicketSortField = z.infer<typeof ticketSortFieldSchema>;
export type SortDirection = z.infer<typeof sortDirectionSchema>;
/** What the client sends. */
export type CreateTicketRequestInput = z.input<typeof createTicketRequestSchema>;
/** What the server has after validation, with defaults filled in. */
export type CreateTicketRequest = z.infer<typeof createTicketRequestSchema>;
export type UpdateTicketRequest = z.infer<typeof updateTicketRequestSchema>;
export type ChangeTicketStatusRequest = z.infer<typeof changeTicketStatusRequestSchema>;
export type AssignTicketRequest = z.infer<typeof assignTicketRequestSchema>;
export type ListTicketsQueryInput = z.input<typeof listTicketsQuerySchema>;
export type ListTicketsQuery = z.infer<typeof listTicketsQuerySchema>;
