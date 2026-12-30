import type { TicketStatus, UserRole } from '@support-desk/shared';
import { StatusTransitionNotAllowedError } from './ticket.errors.js';

const ALL_STATUSES: readonly TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const AGENT_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: ['IN_PROGRESS'],
};

export function getAllowedNextStatuses(
  currentStatus: TicketStatus,
  role: UserRole,
): readonly TicketStatus[] {
  if (role === 'ADMIN') return ALL_STATUSES.filter((status) => status !== currentStatus);
  return AGENT_TRANSITIONS[currentStatus];
}

export function ensureStatusTransitionIsAllowed(
  currentStatus: TicketStatus,
  requestedStatus: TicketStatus,
  role: UserRole,
): void {
  if (!getAllowedNextStatuses(currentStatus, role).includes(requestedStatus)) {
    throw new StatusTransitionNotAllowedError(currentStatus, requestedStatus);
  }
}
