import { z } from 'zod';
import { ticketPrioritySchema, ticketStatusSchema } from './ticket.js';
import { userSchema } from './user.js';

export const DEFAULT_TREND_LENGTH_IN_DAYS = 30;
export const MAXIMUM_TREND_LENGTH_IN_DAYS = 365;

const ticketCountSchema = z.number().int().nonnegative();

const sharedSummaryFields = {
  totalCount: ticketCountSchema,
  openCount: ticketCountSchema,
  inProgressCount: ticketCountSchema,
  resolvedCount: ticketCountSchema,
};

export const statsSummarySchema = z.discriminatedUnion('role', [
  z.object({
    role: z.literal('ADMIN'),
    ...sharedSummaryFields,
    unassignedCount: ticketCountSchema,
  }),
  z.object({
    role: z.literal('SUPPORT_AGENT'),
    ...sharedSummaryFields,
    /** Own tickets that are Open or In Progress. */
    assignedToMeCount: ticketCountSchema,
  }),
]);

export const ticketTrendQuerySchema = z.object({
  days: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAXIMUM_TREND_LENGTH_IN_DAYS)
    .default(DEFAULT_TREND_LENGTH_IN_DAYS),
});

/** One entry per UTC day, oldest first, including days without tickets. */
export const ticketTrendSchema = z.array(
  z.object({
    date: z.iso.date(),
    createdCount: ticketCountSchema,
    resolvedCount: ticketCountSchema,
  }),
);

export const ticketDistributionSchema = z.object({
  byStatus: z.record(ticketStatusSchema, ticketCountSchema),
  byPriority: z.record(ticketPrioritySchema, ticketCountSchema),
});

export const agentWorkloadListSchema = z.array(
  z.object({
    agent: userSchema.pick({ id: true, name: true, email: true }),
    /** Tickets that are Open or In Progress. */
    activeTicketCount: ticketCountSchema,
  }),
);

export type StatsSummaryResponse = z.infer<typeof statsSummarySchema>;
export type TicketTrendQueryInput = z.input<typeof ticketTrendQuerySchema>;
export type TicketTrendQuery = z.infer<typeof ticketTrendQuerySchema>;
export type TicketTrendResponse = z.infer<typeof ticketTrendSchema>;
export type TicketDistributionResponse = z.infer<typeof ticketDistributionSchema>;
export type AgentWorkloadListResponse = z.infer<typeof agentWorkloadListSchema>;
