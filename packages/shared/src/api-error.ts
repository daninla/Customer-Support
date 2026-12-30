import { z } from 'zod';
import { ticketSchema } from './ticket.js';

export const errorCodeSchema = z.enum([
  'VALIDATION_FAILED',
  'NOT_AUTHENTICATED',
  'INVALID_CREDENTIALS',
  'ACTION_NOT_ALLOWED',
  'TICKET_NOT_FOUND',
  'USER_NOT_FOUND',
  'STATUS_TRANSITION_NOT_ALLOWED',
  'TICKET_RESOLVED',
  'TICKET_CHANGED_MEANWHILE',
  'EMAIL_ALREADY_USED',
  'ASSIGNEE_IS_NOT_AGENT',
  'ROUTE_NOT_FOUND',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'TOO_MANY_REQUESTS',
  'INTERNAL_ERROR',
]);

export const fieldErrorSchema = z.object({ field: z.string(), message: z.string() });

export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  details: z.union([
    z.null(),
    /** VALIDATION_FAILED */
    z.array(fieldErrorSchema),
    /** TICKET_CHANGED_MEANWHILE: the ticket as it is now. */
    z.object({ currentTicket: ticketSchema }),
  ]),
});

export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type FieldError = z.infer<typeof fieldErrorSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorSchema>;
