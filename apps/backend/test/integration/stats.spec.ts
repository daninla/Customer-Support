import type { INestApplication } from '@nestjs/common';
import {
  agentWorkloadListSchema,
  recentActivityListSchema,
  statsSummarySchema,
  ticketDistributionSchema,
  ticketTrendSchema,
  type TicketPriority,
  type TicketStatus,
} from '@support-desk/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/database/prisma.service.js';
import {
  deleteAllRecords,
  saveUser,
  signIn,
  startTestApplication,
} from '../support/test-application.js';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** The first moment of a UTC day, so that the dates stay inside that day. */
function startOfDay(daysAgo: number): Date {
  const now = new Date();
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(startOfToday - daysAgo * MILLISECONDS_PER_DAY);
}

describe('statistics', () => {
  let application: INestApplication;
  let prisma: PrismaService;
  let adminCookie: string;
  let agentCookie: string;
  let agentId: string;
  let otherAgentId: string;

  beforeAll(async () => {
    application = await startTestApplication();
    prisma = application.get(PrismaService, { strict: false });
  });
  beforeEach(async () => {
    await deleteAllRecords(application);
    await saveUser(application, { email: 'admin@example.com', role: 'ADMIN' });
    agentId = (await saveUser(application, { email: 'agent@example.com', role: 'SUPPORT_AGENT' }))
      .id;
    otherAgentId = (
      await saveUser(application, { email: 'other@example.com', role: 'SUPPORT_AGENT' })
    ).id;
    adminCookie = await signIn(application, 'admin@example.com');
    agentCookie = await signIn(application, 'agent@example.com');
  });
  afterAll(() => application.close());

  function saveTicket({
    status = 'OPEN',
    priority = 'MEDIUM',
    assigneeId = agentId,
    createdDaysAgo = 0,
    resolvedDaysAgo = [],
  }: {
    status?: TicketStatus;
    priority?: TicketPriority;
    assigneeId?: string | null;
    createdDaysAgo?: number;
    resolvedDaysAgo?: number[];
  } = {}) {
    return prisma.ticket.create({
      data: {
        title: 'Cannot export invoices',
        description: 'The export button does nothing.',
        customerName: 'Olena Koval',
        customerEmail: 'olena@example.com',
        status,
        priority,
        assigneeId,
        createdAt: startOfDay(createdDaysAgo),
        activityEntries: {
          create: resolvedDaysAgo.map((daysAgo) => ({
            type: 'STATUS_CHANGED' as const,
            previousValue: 'IN_PROGRESS',
            newValue: 'RESOLVED',
            actorId: agentId,
            createdAt: startOfDay(daysAgo),
          })),
        },
      },
    });
  }

  async function read(path: string, cookie = agentCookie): Promise<unknown> {
    const response = await request(application.getHttpServer())
      .get(`/api/stats/${path}`)
      .set('Cookie', cookie)
      .expect(200);
    return response.body;
  }

  async function saveTicketsOfEverybody() {
    await saveTicket({ status: 'OPEN', priority: 'HIGH' });
    await saveTicket({ status: 'CLOSED', priority: 'LOW' });
    await saveTicket({ status: 'IN_PROGRESS', assigneeId: otherAgentId });
    await saveTicket({ status: 'RESOLVED', assigneeId: otherAgentId, resolvedDaysAgo: [0] });
    await saveTicket({ status: 'OPEN', assigneeId: null });
    await saveTicket({ status: 'CLOSED', assigneeId: null });
  }

  it('counts only their own tickets for an agent', async () => {
    await saveTicketsOfEverybody();

    expect(statsSummarySchema.parse(await read('summary'))).toEqual({
      role: 'SUPPORT_AGENT',
      totalCount: 2,
      openCount: 1,
      inProgressCount: 0,
      resolvedCount: 0,
      assignedToMeCount: 1,
    });
    expect(ticketDistributionSchema.parse(await read('distribution'))).toEqual({
      byStatus: { OPEN: 1, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 1 },
      byPriority: { LOW: 1, MEDIUM: 0, HIGH: 1, URGENT: 0 },
    });
    expect(ticketTrendSchema.parse(await read('ticket-trend?days=1'))).toMatchObject([
      { createdCount: 2, resolvedCount: 0 },
    ]);
  });

  it('counts every ticket for an Admin, and only active ones as unassigned', async () => {
    await saveTicketsOfEverybody();

    expect(statsSummarySchema.parse(await read('summary', adminCookie))).toEqual({
      role: 'ADMIN',
      totalCount: 6,
      openCount: 2,
      inProgressCount: 1,
      resolvedCount: 1,
      unassignedCount: 1,
    });
  });

  it('returns 30 days by default, with zeros for days without tickets', async () => {
    await saveTicket({ createdDaysAgo: 29 });
    await saveTicket({ createdDaysAgo: 30 });

    const trend = ticketTrendSchema.parse(await read('ticket-trend'));

    expect(trend).toHaveLength(30);
    expect(trend[0]).toEqual({
      date: startOfDay(29).toISOString().slice(0, 10),
      createdCount: 1,
      resolvedCount: 0,
    });
    expect(trend.slice(1).every((day) => day.createdCount === 0)).toBe(true);
  });

  it('counts a resolved ticket once, on its latest resolution, unless it was reopened', async () => {
    await saveTicket({ status: 'RESOLVED', createdDaysAgo: 3, resolvedDaysAgo: [2, 1] });
    await saveTicket({ status: 'CLOSED', createdDaysAgo: 3, resolvedDaysAgo: [2] });
    // Reopened, and closed by an Admin without ever being resolved: neither counts.
    await saveTicket({ status: 'IN_PROGRESS', createdDaysAgo: 3, resolvedDaysAgo: [2] });
    await saveTicket({ status: 'CLOSED', createdDaysAgo: 3 });

    const trend = ticketTrendSchema.parse(await read('ticket-trend?days=4'));

    expect(trend.map((day) => day.resolvedCount)).toEqual([0, 1, 1, 0]);
  });

  it('splits the days of the trend at midnight UTC', async () => {
    const lastMomentOfYesterday = new Date(startOfDay(0).getTime() - 1);
    for (const createdAt of [lastMomentOfYesterday, startOfDay(0)]) {
      const { id } = await saveTicket();
      await prisma.ticket.update({ where: { id }, data: { createdAt } });
    }

    const trend = ticketTrendSchema.parse(await read('ticket-trend?days=2'));

    expect(trend.map((day) => day.createdCount)).toEqual([1, 1]);
  });

  it('rejects a trend of zero days', async () => {
    await request(application.getHttpServer())
      .get('/api/stats/ticket-trend?days=0')
      .set('Cookie', agentCookie)
      .expect(400);
  });

  it('shows the 10 newest entries of their own tickets only', async () => {
    const ownTicket = await saveTicket({
      resolvedDaysAgo: Array.from({ length: 11 }, (_, daysAgo) => daysAgo + 1),
    });
    await saveTicket({ assigneeId: otherAgentId, resolvedDaysAgo: [0] });

    const entries = recentActivityListSchema.parse(await read('recent-activity'));

    expect(entries.map((entry) => entry.createdAt)).toEqual(
      Array.from({ length: 10 }, (_, position) => startOfDay(position + 1).toISOString()),
    );
    expect(entries.every((entry) => entry.ticket.id === ownTicket.id)).toBe(true);
    expect(
      recentActivityListSchema.parse(await read('recent-activity', adminCookie))[0]?.ticket.id,
    ).not.toBe(ownTicket.id);
  });

  it('shows an Admin the active tickets of every agent, also of agents without any', async () => {
    await saveTicket({ status: 'OPEN' });
    await saveTicket({ status: 'IN_PROGRESS' });
    await saveTicket({ status: 'RESOLVED' });

    const workload = agentWorkloadListSchema.parse(await read('agent-workload', adminCookie));

    expect(
      Object.fromEntries(workload.map((row) => [row.agent.id, row.activeTicketCount])),
    ).toEqual({ [agentId]: 2, [otherAgentId]: 0 });
  });

  it('refuses the agent workload to an agent', async () => {
    await request(application.getHttpServer())
      .get('/api/stats/agent-workload')
      .set('Cookie', agentCookie)
      .expect(403);
  });
});
