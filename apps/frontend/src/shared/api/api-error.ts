import type { ErrorCode, FieldError, TicketResponse } from '@support-desk/shared';

/** Failures that happen before the API can answer in its own format. */
export type ClientErrorCode = 'SERVER_UNREACHABLE' | 'UNEXPECTED_RESPONSE';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode | ClientErrorCode,
    message: string,
    readonly details: unknown = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get fieldErrors(): FieldError[] {
    return this.code === 'VALIDATION_FAILED' && Array.isArray(this.details)
      ? (this.details as FieldError[])
      : [];
  }

  /** How the ticket looks now, when a change was refused because somebody else was faster. */
  get currentTicket(): TicketResponse | undefined {
    return this.code === 'TICKET_CHANGED_MEANWHILE'
      ? (this.details as { currentTicket: TicketResponse } | null)?.currentTicket
      : undefined;
  }
}

const FAILURE_DESCRIPTIONS: Partial<Record<ErrorCode | ClientErrorCode, string>> = {
  INVALID_CREDENTIALS: 'Wrong email or password.',
  SERVER_UNREACHABLE: 'Cannot reach the server. Check your connection and try again.',
  TICKET_CHANGED_MEANWHILE:
    'Somebody else changed this ticket. You now see its latest state; try again if needed.',
  STATUS_TRANSITION_NOT_ALLOWED: 'This status change is no longer allowed.',
  TICKET_RESOLVED: 'This ticket is resolved. Reopen it to add a comment.',
  ACTION_NOT_ALLOWED: 'You are not allowed to do this.',
  TICKET_NOT_FOUND: 'This ticket no longer exists.',
  ASSIGNEE_IS_NOT_AGENT: 'Only a support agent can be assigned.',
  TOO_MANY_REQUESTS: 'Too many attempts. Wait a minute and try again.',
};

/** Text for the user. Server messages are never shown as they are. */
export function describeFailure(error: unknown): string {
  const description = error instanceof ApiError ? FAILURE_DESCRIPTIONS[error.code] : undefined;
  return description ?? 'Something went wrong on our side. Try again.';
}
