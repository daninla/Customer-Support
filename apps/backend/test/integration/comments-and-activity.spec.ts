import type { INestApplication } from '@nestjs/common';
import {
  activityEntryListSchema,
  apiErrorSchema,
  commentListSchema,
  commentSchema,
  MAXIMUM_COMMENT_LENGTH,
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

const LONG_AGO = new Date('2026-01-01T00:00:00.000Z');

describe('comments and activity', () => {
  let application: INestApplication;
  let prisma: PrismaService;
  let adminCookie: string;
  let agentCookie: string;
  let otherAgentCookie: string;
  let agentId: string;

  beforeAll(async () => {
    application = await startTestApplication();
    prisma = application.get(PrismaService, { strict: false });
  });
  beforeEach(async () => {
    await deleteAllRecords(application);
    await saveUser(application, { email: 'admin@example.com', role: 'ADMIN' });
    agentId = (await saveUser(application, { email: 'agent@example.com', role: 'SUPPORT_AGENT' }))
      .id;
    await saveUser(application, { email: 'other@example.com', role: 'SUPPORT_AGENT' });
    adminCookie = await signIn(application, 'admin@example.com');
    agentCookie = await signIn(application, 'agent@example.com');
    otherAgentCookie = await signIn(application, 'other@example.com');
  });
  afterAll(() => application.close());

  const api = () => request(application.getHttpServer());

  function saveTicketOfAgent(status: TicketStatus = 'OPEN') {
    return prisma.ticket.create({
      data: {
        title: 'Cannot export invoices',
        description: 'The export button does nothing.',
        customerName: 'Olena Koval',
        customerEmail: 'olena@example.com',
        status,
        assigneeId: agentId,
        createdAt: LONG_AGO,
        updatedAt: LONG_AGO,
      },
    });
  }

  const postComment = (ticketId: string, body: string, cookie = agentCookie) =>
    api().post(`/api/tickets/${ticketId}/comments`).set('Cookie', cookie).send({ body });

  const get = (path: string, cookie = agentCookie) =>
    api().get(`/api/tickets/${path}`).set('Cookie', cookie);

  async function expectNothingSaved(ticketId: string) {
    expect(await prisma.comment.count()).toBe(0);
    expect(await prisma.activityEntry.count()).toBe(0);
    const ticket = await prisma.ticket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(ticket.updatedAt).toEqual(LONG_AGO);
  }

  describe('adding a comment', () => {
    it.each(['OPEN', 'IN_PROGRESS', 'CLOSED'] as const)(
      'accepts a comment while the ticket is %s, logs it once and updates the ticket',
      async (status) => {
        const ticket = await saveTicketOfAgent(status);

        const response = await postComment(ticket.id, '  Looking into it.  ').expect(201);

        const comment = commentSchema.parse(response.body);
        expect(comment).toMatchObject({ body: 'Looking into it.', author: { id: agentId } });
        expect(await prisma.activityEntry.findMany()).toMatchObject([
          { type: 'COMMENT_ADDED', actorId: agentId, previousValue: null, newValue: null },
        ]);
        const savedTicket = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
        expect(savedTicket.updatedAt.toISOString()).toBe(comment.createdAt);
      },
    );

    it('rejects a new comment while the ticket is Resolved and saves nothing', async () => {
      const ticket = await saveTicketOfAgent('RESOLVED');

      const response = await postComment(ticket.id, 'One more thing.', adminCookie).expect(409);

      expect(apiErrorSchema.parse(response.body).code).toBe('TICKET_RESOLVED');
      await expectNothingSaved(ticket.id);
    });

    it('accepts comments again after the ticket is reopened', async () => {
      const ticket = await saveTicketOfAgent('RESOLVED');

      await api()
        .patch(`/api/tickets/${ticket.id}/status`)
        .set('Cookie', agentCookie)
        .send({ status: 'IN_PROGRESS', expectedCurrentStatus: 'RESOLVED' })
        .expect(200);

      await postComment(ticket.id, 'It came back.').expect(201);
    });

    it('checks the status after waiting for a change that is still being saved', async () => {
      const ticket = await saveTicketOfAgent('IN_PROGRESS');
      let pendingResponse: Promise<request.Response> | undefined;

      await prisma.$transaction(async (transaction) => {
        await transaction.ticket.update({
          where: { id: ticket.id },
          data: { status: 'RESOLVED', updatedAt: LONG_AGO },
        });
        // `then` starts the request now, while this transaction still holds the ticket.
        pendingResponse = postComment(ticket.id, 'Too late.').then((response) => response);
        await new Promise((resolve) => setTimeout(resolve, 300));
      });

      expect((await pendingResponse!).status).toBe(409);
      await expectNothingSaved(ticket.id);
    });

    it.each([
      ['an empty comment', '   '],
      ['a comment that is too long', 'a'.repeat(MAXIMUM_COMMENT_LENGTH + 1)],
    ])('rejects %s', async (_case, body) => {
      const ticket = await saveTicketOfAgent();

      const response = await postComment(ticket.id, body).expect(400);

      expect(apiErrorSchema.parse(response.body).code).toBe('VALIDATION_FAILED');
      await expectNothingSaved(ticket.id);
    });
  });

  it('lists comments and history oldest first', async () => {
    const ticket = await saveTicketOfAgent();
    const later = new Date('2026-01-03T00:00:00.000Z');
    const earlier = new Date('2026-01-02T00:00:00.000Z');
    // Saved newest first, so that the order cannot come from the order of insertion.
    for (const createdAt of [later, earlier]) {
      const text = createdAt.toISOString();
      await prisma.comment.create({
        data: { body: text, ticketId: ticket.id, authorId: agentId, createdAt },
      });
      await prisma.activityEntry.create({
        data: {
          type: 'DETAILS_UPDATED',
          newValue: text,
          ticketId: ticket.id,
          actorId: agentId,
          createdAt,
        },
      });
    }

    const comments = commentListSchema.parse((await get(`${ticket.id}/comments`)).body);
    const history = activityEntryListSchema.parse((await get(`${ticket.id}/activity`)).body);

    const expectedOrder = [earlier.toISOString(), later.toISOString()];
    expect(comments.map((comment) => comment.body)).toEqual(expectedOrder);
    expect(history.map((entry) => entry.newValue)).toEqual(expectedOrder);
  });

  it("lets an agent read the comments and history of another agent's ticket", async () => {
    const ticket = await saveTicketOfAgent();
    await postComment(ticket.id, 'Looking into it.').expect(201);

    const comments = await get(`${ticket.id}/comments`, otherAgentCookie).expect(200);
    const history = await get(`${ticket.id}/activity`, otherAgentCookie).expect(200);

    expect(commentListSchema.parse(comments.body)).toHaveLength(1);
    expect(activityEntryListSchema.parse(history.body)).toHaveLength(1);
  });

  it.each(['OPEN', 'RESOLVED'] as const)(
    "refuses a comment on another agent's %s ticket and saves nothing",
    async (status) => {
      const ticket = await saveTicketOfAgent(status);

      const response = await postComment(ticket.id, 'Not mine.', otherAgentCookie).expect(403);

      expect(apiErrorSchema.parse(response.body).code).toBe('ACTION_NOT_ALLOWED');
      await expectNothingSaved(ticket.id);
    },
  );

  it('answers 404 for a ticket that does not exist', async () => {
    const unknownId = '00000000-0000-4000-8000-000000000000';

    for (const response of [
      await get(`${unknownId}/comments`),
      await get(`${unknownId}/activity`),
      await postComment(unknownId, 'Hello.'),
    ]) {
      expect(response.status).toBe(404);
      expect(apiErrorSchema.parse(response.body).code).toBe('TICKET_NOT_FOUND');
    }
  });
});
