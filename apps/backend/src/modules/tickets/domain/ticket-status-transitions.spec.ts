import type { TicketStatus, UserRole } from '@support-desk/shared';
import { describe, expect, it } from 'vitest';
import {
  ensureStatusTransitionIsAllowed,
  getAllowedNextStatuses,
} from './ticket-status-transitions.js';
import { StatusTransitionNotAllowedError } from './ticket.errors.js';

// Written out in full, so that the table can be compared with SPEC.md line by line.
const PAIRS: [UserRole, TicketStatus, TicketStatus, boolean][] = [
  ['SUPPORT_AGENT', 'OPEN', 'OPEN', false],
  ['SUPPORT_AGENT', 'OPEN', 'IN_PROGRESS', true],
  ['SUPPORT_AGENT', 'OPEN', 'RESOLVED', false],
  ['SUPPORT_AGENT', 'OPEN', 'CLOSED', false],
  ['SUPPORT_AGENT', 'IN_PROGRESS', 'OPEN', false],
  ['SUPPORT_AGENT', 'IN_PROGRESS', 'IN_PROGRESS', false],
  ['SUPPORT_AGENT', 'IN_PROGRESS', 'RESOLVED', true],
  ['SUPPORT_AGENT', 'IN_PROGRESS', 'CLOSED', false],
  ['SUPPORT_AGENT', 'RESOLVED', 'OPEN', false],
  ['SUPPORT_AGENT', 'RESOLVED', 'IN_PROGRESS', true],
  ['SUPPORT_AGENT', 'RESOLVED', 'RESOLVED', false],
  ['SUPPORT_AGENT', 'RESOLVED', 'CLOSED', true],
  ['SUPPORT_AGENT', 'CLOSED', 'OPEN', false],
  ['SUPPORT_AGENT', 'CLOSED', 'IN_PROGRESS', true],
  ['SUPPORT_AGENT', 'CLOSED', 'RESOLVED', false],
  ['SUPPORT_AGENT', 'CLOSED', 'CLOSED', false],
  ['ADMIN', 'OPEN', 'OPEN', false],
  ['ADMIN', 'OPEN', 'IN_PROGRESS', true],
  ['ADMIN', 'OPEN', 'RESOLVED', true],
  ['ADMIN', 'OPEN', 'CLOSED', true],
  ['ADMIN', 'IN_PROGRESS', 'OPEN', true],
  ['ADMIN', 'IN_PROGRESS', 'IN_PROGRESS', false],
  ['ADMIN', 'IN_PROGRESS', 'RESOLVED', true],
  ['ADMIN', 'IN_PROGRESS', 'CLOSED', true],
  ['ADMIN', 'RESOLVED', 'OPEN', true],
  ['ADMIN', 'RESOLVED', 'IN_PROGRESS', true],
  ['ADMIN', 'RESOLVED', 'RESOLVED', false],
  ['ADMIN', 'RESOLVED', 'CLOSED', true],
  ['ADMIN', 'CLOSED', 'OPEN', true],
  ['ADMIN', 'CLOSED', 'IN_PROGRESS', true],
  ['ADMIN', 'CLOSED', 'RESOLVED', true],
  ['ADMIN', 'CLOSED', 'CLOSED', false],
];

describe('ticket status transitions', () => {
  it.each(PAIRS)('%s from %s to %s: allowed is %s', (role, from, to, isAllowed) => {
    const change = () => ensureStatusTransitionIsAllowed(from, to, role);

    expect(getAllowedNextStatuses(from, role).includes(to)).toBe(isAllowed);
    if (isAllowed) expect(change).not.toThrow();
    else expect(change).toThrow(StatusTransitionNotAllowedError);
  });
});
