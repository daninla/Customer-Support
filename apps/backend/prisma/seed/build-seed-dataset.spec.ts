import {
  createUserRequestSchema,
  ticketStatusSchema,
  type TicketStatus,
} from '@support-desk/shared';
import { describe, expect, it } from 'vitest';
import { buildSeedDataset, type SeedTicket } from './build-seed-dataset.js';
import { DEMO_ACCOUNTS, DEMO_ADMIN, DEMO_AGENTS } from './demo-accounts.js';

// Just after midnight is the moment when an event could most easily land in the future.
const now = new Date('2026-12-30T00:00:01.000Z');
const { tickets, comments, activityEntries } = buildSeedDataset(now);

const ALLOWED_AGENT_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: ['IN_PROGRESS'],
};

function historyOf(ticket: SeedTicket) {
  return activityEntries.filter((entry) => entry.ticketId === ticket.id);
}

describe('buildSeedDataset', () => {
  it('gives the same result on every run of the same day', () => {
    expect(buildSeedDataset(now)).toEqual({ tickets, comments, activityEntries });
  });

  it('creates 60 tickets in every status and priority, some unassigned', () => {
    expect(tickets).toHaveLength(60);
    expect(new Set(tickets.map((ticket) => ticket.status)).size).toBe(4);
    expect(new Set(tickets.map((ticket) => ticket.priority)).size).toBe(4);
    expect(tickets.filter((ticket) => ticket.assigneeId === null).length).toBeGreaterThan(0);
  });

  it('gives one agent more than 20 tickets in one status', () => {
    const busiestColumnSizes = DEMO_AGENTS.flatMap((agent) =>
      ticketStatusSchema.options.map(
        (status) =>
          tickets.filter((ticket) => ticket.assigneeId === agent.id && ticket.status === status)
            .length,
      ),
    );

    expect(Math.max(...busiestColumnSizes)).toBeGreaterThan(20);
  });

  it('keeps every date in the past and within the last 30 days', () => {
    const earliestAllowedTime = Date.parse('2026-12-01T00:00:00.000Z');

    for (const record of [...tickets, ...comments, ...activityEntries]) {
      expect(record.createdAt.getTime()).toBeGreaterThanOrEqual(earliestAllowedTime);
      expect(record.createdAt.getTime()).toBeLessThan(now.getTime());
    }
  });

  it('has a history that leads to the current state of every ticket', () => {
    for (const ticket of tickets) {
      const history = historyOf(ticket);
      const firstAssigneeChange = history.find((entry) => entry.type === 'ASSIGNEE_CHANGED');
      let status: TicketStatus = 'OPEN';
      let priority: string | null = null;
      // Creation does not log the assignee (P17), so it is read from the first change.
      let assigneeName: string | null = firstAssigneeChange
        ? firstAssigneeChange.previousValue
        : (DEMO_AGENTS.find((agent) => agent.id === ticket.assigneeId)?.name ?? null);
      let lastTicketChange = ticket.createdAt;

      expect(history[0]?.type).toBe('TICKET_CREATED');
      expect(history[0]?.createdAt).toEqual(ticket.createdAt);

      for (const entry of history) {
        const actingAgent = DEMO_AGENTS.find((agent) => agent.id === entry.actorId);
        if (actingAgent && entry.type !== 'TICKET_CREATED') {
          expect(assigneeName).toBe(actingAgent.name);
        }
        if (entry.type === 'STATUS_CHANGED') {
          expect(entry.previousValue).toBe(status);
          if (actingAgent) expect(ALLOWED_AGENT_TRANSITIONS[status]).toContain(entry.newValue);
          status = entry.newValue as TicketStatus;
        }
        if (entry.type === 'PRIORITY_CHANGED') {
          expect(entry.previousValue).not.toBe(entry.newValue);
          priority = entry.newValue;
        }
        if (entry.type === 'ASSIGNEE_CHANGED') {
          expect(entry.actorId).toBe(DEMO_ADMIN.id);
          expect(entry.previousValue).toBe(assigneeName);
          assigneeName = entry.newValue;
        }
        if (entry.type === 'COMMENT_ADDED') expect(status).not.toBe('RESOLVED');
        else lastTicketChange = entry.createdAt;
      }

      expect(status).toBe(ticket.status);
      expect(priority ?? ticket.priority).toBe(ticket.priority);
      expect(assigneeName).toBe(
        DEMO_AGENTS.find((agent) => agent.id === ticket.assigneeId)?.name ?? null,
      );
      expect(ticket.updatedAt).toEqual(lastTicketChange);
    }
  });

  it('logs exactly one activity entry for every comment', () => {
    const toKey = (ticketId: string, authorId: string, createdAt: Date) =>
      `${ticketId} ${authorId} ${createdAt.toISOString()}`;

    expect(
      activityEntries
        .filter((entry) => entry.type === 'COMMENT_ADDED')
        .map((entry) => toKey(entry.ticketId, entry.actorId, entry.createdAt)),
    ).toEqual(
      comments.map((comment) => toKey(comment.ticketId, comment.authorId, comment.createdAt)),
    );
  });

  it('uses demo accounts that the application would accept', () => {
    for (const account of DEMO_ACCOUNTS) {
      expect(createUserRequestSchema.parse(account).email).toBe(account.email);
    }
  });
});
