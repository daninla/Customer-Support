import type { ApiErrorResponse, TicketResponse, TicketStatus } from '@support-desk/shared';
import { DomainError } from '../../../common/domain/domain-error.js';
import type { Ticket } from './ticket.js';

const STATUS_NAMES: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export class TicketNotFoundError extends DomainError {
  readonly code = 'TICKET_NOT_FOUND';

  constructor() {
    super('This ticket does not exist.');
  }
}

export class StatusTransitionNotAllowedError extends DomainError {
  readonly code = 'STATUS_TRANSITION_NOT_ALLOWED';

  constructor(currentStatus: TicketStatus, requestedStatus: TicketStatus) {
    super(
      `A ticket cannot be moved from ${STATUS_NAMES[currentStatus]} to ${STATUS_NAMES[requestedStatus]}.`,
    );
  }
}

export class TicketChangedMeanwhileError extends DomainError {
  readonly code = 'TICKET_CHANGED_MEANWHILE';
  override readonly details: ApiErrorResponse['details'];

  /** `currentTicketResponse` is added by `presentation`, which knows how a ticket is sent. */
  constructor(
    readonly currentTicket: Ticket,
    currentTicketResponse: TicketResponse | null = null,
  ) {
    super('Somebody else changed this ticket. Check its current status and try again.');
    this.details = currentTicketResponse && { currentTicket: currentTicketResponse };
  }
}

export class TicketResolvedError extends DomainError {
  readonly code = 'TICKET_RESOLVED';

  constructor() {
    super('A resolved ticket does not accept comments. Reopen it first.');
  }
}

export class AssigneeIsNotAgentError extends DomainError {
  readonly code = 'ASSIGNEE_IS_NOT_AGENT';

  constructor() {
    super('Only a support agent can be assigned to a ticket.');
  }
}
