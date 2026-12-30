import type { z } from 'zod';

const MESSAGE_FOR_MISSING_VALUE: Record<string, string> = {
  title: 'Enter a title.',
  description: 'Enter a description.',
  customerName: 'Enter the customer’s name.',
};

/** Wording for the rules of the shared schema, which carries none for these. */
export function describeInvalidTicketField(issue: z.core.$ZodRawIssue): string | undefined {
  const fieldName = String(issue.path?.[0]);

  if (fieldName === 'assigneeId') return 'Choose an assignee.';
  if (fieldName === 'customerEmail') return 'Enter a valid email address.';
  if (issue.code === 'too_small') return MESSAGE_FOR_MISSING_VALUE[fieldName];
  if (issue.code === 'too_big') return `Use at most ${String(issue.maximum)} characters.`;
  return undefined;
}
