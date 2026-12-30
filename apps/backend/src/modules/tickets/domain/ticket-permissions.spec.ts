import { describe, expect, it } from 'vitest';
import { ActionNotAllowedError } from '../../../common/domain/access.errors.js';
import {
  canAssignTickets,
  canCommentOnTicket,
  canDeleteTickets,
  canEditTicket,
  canSeeTicket,
  chooseAssigneeIdForNewTicket,
  doesStatusAcceptComments,
  ensureRoleCanBeAssigned,
} from './ticket-permissions.js';
import { AssigneeIsNotAgentError } from './ticket.errors.js';
import type { Ticket } from './ticket.js';

const admin = { id: 'admin', role: 'ADMIN' } as const;
const assignedAgent = { id: 'assigned-agent', role: 'SUPPORT_AGENT' } as const;
const otherAgent = { id: 'other-agent', role: 'SUPPORT_AGENT' } as const;

const ticket: Ticket = {
  id: 'ticket',
  number: 1,
  title: 'Title',
  description: 'Description',
  status: 'OPEN',
  priority: 'MEDIUM',
  customerName: 'Customer',
  customerEmail: 'customer@example.com',
  assignee: { id: assignedAgent.id, name: 'Assigned Agent' },
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('ticket permissions', () => {
  it.each([
    ['an Admin', admin, true, true, true],
    ['the assigned agent', assignedAgent, true, false, false],
    ['another agent', otherAgent, false, false, false],
  ])('%s: see and edit %s, assign %s, delete %s', (_who, user, canSee, canAssign, canDelete) => {
    expect(canSeeTicket(ticket, user)).toBe(canSee);
    expect(canEditTicket(ticket, user)).toBe(canSee);
    expect(canCommentOnTicket(ticket, user)).toBe(canSee);
    expect(canAssignTickets(user)).toBe(canAssign);
    expect(canDeleteTickets(user)).toBe(canDelete);
  });

  it('blocks comments only while a ticket is Resolved', () => {
    expect(doesStatusAcceptComments('OPEN')).toBe(true);
    expect(doesStatusAcceptComments('IN_PROGRESS')).toBe(true);
    expect(doesStatusAcceptComments('RESOLVED')).toBe(false);
    expect(doesStatusAcceptComments('CLOSED')).toBe(true);
  });

  it('assigns an agent to their own new ticket and lets an Admin choose', () => {
    expect(chooseAssigneeIdForNewTicket(undefined, assignedAgent)).toBe(assignedAgent.id);
    expect(chooseAssigneeIdForNewTicket(assignedAgent.id, assignedAgent)).toBe(assignedAgent.id);
    expect(() => chooseAssigneeIdForNewTicket(otherAgent.id, assignedAgent)).toThrow(
      ActionNotAllowedError,
    );
    expect(chooseAssigneeIdForNewTicket(undefined, admin)).toBeNull();
    expect(chooseAssigneeIdForNewTicket(otherAgent.id, admin)).toBe(otherAgent.id);
  });

  it('accepts only a Support Agent as an assignee', () => {
    expect(() => ensureRoleCanBeAssigned('SUPPORT_AGENT')).not.toThrow();
    expect(() => ensureRoleCanBeAssigned('ADMIN')).toThrow(AssigneeIsNotAgentError);
  });
});
