import { z } from 'zod';
import { ticketSchema } from './ticket.js';
import { userReferenceSchema } from './user.js';

export const activityTypeSchema = z.enum([
  'TICKET_CREATED',
  'STATUS_CHANGED',
  'PRIORITY_CHANGED',
  'ASSIGNEE_CHANGED',
  'DETAILS_UPDATED',
  'COMMENT_ADDED',
]);

export const activityEntrySchema = z.object({
  id: z.uuid(),
  type: activityTypeSchema,
  previousValue: z.string().nullable(),
  newValue: z.string().nullable(),
  actor: userReferenceSchema,
  createdAt: z.iso.datetime(),
});

export const activityEntryListSchema = z.array(activityEntrySchema);

/** An entry of the dashboard feed, which also has to say which ticket it belongs to. */
export const recentActivityEntrySchema = activityEntrySchema.extend({
  ticket: ticketSchema.pick({ id: true, number: true, title: true }),
});

export const recentActivityListSchema = z.array(recentActivityEntrySchema);

export type ActivityType = z.infer<typeof activityTypeSchema>;
export type ActivityEntryResponse = z.infer<typeof activityEntrySchema>;
export type RecentActivityEntryResponse = z.infer<typeof recentActivityEntrySchema>;
