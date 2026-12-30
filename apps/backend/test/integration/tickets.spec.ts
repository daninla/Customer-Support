import type { INestApplication } from '@nestjs/common';
import { apiErrorSchema, ticketPageSchema, ticketSchema } from '@support-desk/shared';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/database/prisma.service.js';
import {
  deleteAllRecords,
  saveUser,
  signIn,
  startTestApplication,
} from '../support/test-application.js';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

const newTicket = {
  title: 'Cannot export invoices',
  description: 'The export button does nothing.',
  customerName: 'Olena Koval',
  customerEmail: 'olena@example.com',
};

describe('tickets', () => {
  let application: INestApplication;
  let prisma: PrismaService;
  let adminCookie: string;
  let agentCookie: string;
  let otherAgentCookie: string;
  let adminId: string;
  let agentId: string;
  let otherAgentId: string;

  beforeAll(async () => {
    application = await startTestApplication();
    prisma = application.get(PrismaService, { strict: false });
  });
  beforeEach(async () => {
    await deleteAllRecords(application);
    adminId = (await saveUser(application, { email: 'admin@example.com', role: 'ADMIN' })).id;
    agentId = (await saveUser(application, { email: 'agent@example.com', role: 'SUPPORT_AGENT' }))
      .id;
    otherAgentId = (
      await saveUser(application, { email: 'other@example.com', role: 'SUPPORT_AGENT' })
    ).id;
    adminCookie = await signIn(application, 'admin@example.com');
    agentCookie = await signIn(application, 'agent@example.com');
    otherAgentCookie = await signIn(application, 'other@example.com');
  });
  afterAll(() => application.close());

  const api = () => request(application.getHttpServer());

  async function createTicket(overrides: object = {}, cookie = adminCookie) {
    const response = await api()
      .post('/api/tickets')
      .set('Cookie', cookie)
      .send({
        ...newTicket,
        // An Admin has to name an assignee; an agent is assigned to themselves.
        ...(cookie === adminCookie && { assigneeId: agentId }),
        ...overrides,
      })
      .expect(201);
    return ticketSchema.parse(response.body);
  }

  const patch = (path: string, body: object, cookie = adminCookie) =>
    api().patch(`/api/tickets/${path}`).set('Cookie', cookie).send(body);

  /** Entries without the one written when the ticket was created. */
  async function readChanges(ticketId: string) {
    const entries = await prisma.activityEntry.findMany({
      where: { ticketId, type: { not: 'TICKET_CREATED' } },
      orderBy: [{ createdAt: 'asc' }, { type: 'asc' }],
    });
    return entries.map(({ type, previousValue, newValue, actorId }) => ({
      type,
      previousValue,
      newValue,
      actorId,
    }));
  }

  /** An Admin cannot create a ticket without an assignee, but may take the assignee away. */
  async function createUnassignedTicket(overrides: object = {}) {
    const { id } = await createTicket(overrides);
    const response = await patch(`${id}/assignee`, { assigneeId: null }).expect(200);
    await prisma.activityEntry.deleteMany({ where: { ticketId: id, type: 'ASSIGNEE_CHANGED' } });
    return ticketSchema.parse(response.body);
  }

  const readTicket = (ticketId: string) =>
    prisma.ticket.findUniqueOrThrow({ where: { id: ticketId } });

  async function listTitles(queryString: string, cookie = adminCookie) {
    const response = await api()
      .get(`/api/tickets?${queryString}`)
      .set('Cookie', cookie)
      .expect(200);
    return ticketPageSchema.parse(response.body).items.map((ticket) => ticket.title);
  }

  describe('creating', () => {
    it('requires an assignee from an Admin and saves nothing without one', async () => {
      const response = await api()
        .post('/api/tickets')
        .set('Cookie', adminCookie)
        .send(newTicket)
        .expect(400);

      expect(response.body).toMatchObject({
        code: 'VALIDATION_FAILED',
        details: [{ field: 'assigneeId', message: 'Choose an assignee.' }],
      });
      expect(await prisma.ticket.count()).toBe(0);
    });

    it('creates an open ticket for an Admin and logs it once', async () => {
      const ticket = await createTicket({ customerEmail: '  OLENA@Example.com ' });

      expect(ticket).toMatchObject({
        status: 'OPEN',
        priority: 'MEDIUM',
        assignee: { id: agentId },
        customerEmail: 'olena@example.com',
        allowedNextStatuses: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
        permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
      });
      expect(await prisma.activityEntry.findMany()).toMatchObject([
        { type: 'TICKET_CREATED', actorId: adminId, previousValue: null, newValue: null },
      ]);
    });

    it('logs only the creation when an Admin chooses an assignee', async () => {
      const ticket = await createTicket({ assigneeId: agentId });

      expect(ticket.assignee?.id).toBe(agentId);
      expect(await prisma.activityEntry.count()).toBe(1);
    });

    it('assigns the ticket of an agent to that agent', async () => {
      const ticket = await createTicket({}, agentCookie);

      expect(ticket.assignee?.id).toBe(agentId);
      expect(ticket.allowedNextStatuses).toEqual(['IN_PROGRESS']);
      expect(ticket.permissions).toMatchObject({ canAssign: false, canDelete: false });
    });

    it('accepts an agent naming themselves with an upper-case id', async () => {
      const ticket = await createTicket({ assigneeId: agentId.toUpperCase() }, agentCookie);

      expect(ticket.assignee?.id).toBe(agentId);
    });

    it.each([
      ['an agent choosing somebody else', () => otherAgentId, 'agent', 403, 'ACTION_NOT_ALLOWED'],
      ['an Admin as assignee', () => adminId, 'admin', 422, 'ASSIGNEE_IS_NOT_AGENT'],
      ['an unknown assignee', () => UNKNOWN_ID, 'admin', 404, 'USER_NOT_FOUND'],
    ])('rejects %s and saves nothing', async (_case, assigneeId, creator, status, code) => {
      const response = await api()
        .post('/api/tickets')
        .set('Cookie', creator === 'admin' ? adminCookie : agentCookie)
        .send({ ...newTicket, assigneeId: assigneeId() })
        .expect(status);

      expect(response.body.code).toBe(code);
      expect(await prisma.ticket.count()).toBe(0);
      expect(await prisma.activityEntry.count()).toBe(0);
    });

    it('names every invalid field', async () => {
      const response = await api()
        .post('/api/tickets')
        .set('Cookie', adminCookie)
        .send({ ...newTicket, title: ' ', customerEmail: 'nope', priority: 'HUGE' })
        .expect(400);

      expect(response.body.details.map((detail: { field: string }) => detail.field)).toEqual([
        'title',
        'priority',
        'customerEmail',
      ]);
    });

    it('does not fail on a null character', async () => {
      const response = await api()
        .post('/api/tickets')
        .set('Cookie', adminCookie)
        .send({ ...newTicket, title: 'Broken\u0000title' });

      expect(response.status).toBe(400);
    });

    it('requires a session', async () => {
      await api().get('/api/tickets').expect(401);
      await api().post('/api/tickets').send(newTicket).expect(401);
    });
  });

  describe('updating details', () => {
    it('saves the change with one entry per kind of change', async () => {
      const { id } = await createTicket();

      await patch(id, { priority: 'HIGH' }).expect(200);
      await patch(id, { title: 'New title', description: 'New description' }).expect(200);

      expect(await readChanges(id)).toEqual([
        { type: 'PRIORITY_CHANGED', previousValue: 'MEDIUM', newValue: 'HIGH', actorId: adminId },
        {
          type: 'DETAILS_UPDATED',
          previousValue: null,
          newValue: 'title, description',
          actorId: adminId,
        },
      ]);
    });

    it('lets an agent change the details and priority of their own ticket', async () => {
      const { id } = await createTicket({ assigneeId: agentId });

      await patch(id, { title: 'New title', priority: 'HIGH' }, agentCookie).expect(200);

      expect(await readTicket(id)).toMatchObject({ title: 'New title', priority: 'HIGH' });
      expect(await readChanges(id)).toEqual(
        expect.arrayContaining([
          { type: 'PRIORITY_CHANGED', previousValue: 'MEDIUM', newValue: 'HIGH', actorId: agentId },
          { type: 'DETAILS_UPDATED', previousValue: null, newValue: 'title', actorId: agentId },
        ]),
      );
      expect(await readChanges(id)).toHaveLength(2);
    });

    it('leaves the ticket and its history alone when nothing differs', async () => {
      const ticket = await createTicket();

      const response = await patch(ticket.id, { title: ticket.title, priority: 'MEDIUM' }).expect(
        200,
      );

      expect(response.body.updatedAt).toBe(ticket.updatedAt);
      expect(await readChanges(ticket.id)).toEqual([]);
    });

    it('rejects an invalid or empty change', async () => {
      const ticket = await createTicket();

      await patch(ticket.id, {}).expect(400);
      await patch(ticket.id, { title: 'Valid', priority: 'HUGE' }).expect(400);

      expect((await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } })).title).toBe(
        ticket.title,
      );
      expect(await readChanges(ticket.id)).toEqual([]);
    });
  });

  describe('changing status', () => {
    it('saves an allowed change with one entry', async () => {
      const { id } = await createTicket({ assigneeId: agentId });

      const response = await patch(
        `${id}/status`,
        { status: 'IN_PROGRESS', expectedCurrentStatus: 'OPEN' },
        agentCookie,
      ).expect(200);

      expect(response.body.status).toBe('IN_PROGRESS');
      expect(await readChanges(id)).toEqual([
        {
          type: 'STATUS_CHANGED',
          previousValue: 'OPEN',
          newValue: 'IN_PROGRESS',
          actorId: agentId,
        },
      ]);
    });

    it('rejects a transition an agent may not make', async () => {
      const { id } = await createTicket({ assigneeId: agentId });

      const response = await patch(
        `${id}/status`,
        { status: 'CLOSED', expectedCurrentStatus: 'OPEN' },
        agentCookie,
      ).expect(409);

      expect(response.body.code).toBe('STATUS_TRANSITION_NOT_ALLOWED');
      expect((await prisma.ticket.findUniqueOrThrow({ where: { id } })).status).toBe('OPEN');
      expect(await readChanges(id)).toEqual([]);
    });

    it('answers a stale expectation with the current ticket', async () => {
      const { id } = await createTicket();

      const response = await patch(`${id}/status`, {
        status: 'CLOSED',
        expectedCurrentStatus: 'RESOLVED',
      }).expect(409);

      const error = apiErrorSchema.parse(response.body);
      expect(error.code).toBe('TICKET_CHANGED_MEANWHILE');
      expect(error.details).toMatchObject({ currentTicket: { id, status: 'OPEN' } });
      expect(await readChanges(id)).toEqual([]);
    });

    it('changes nothing when the ticket already has the status, even if expected is stale', async () => {
      const ticket = await createTicket();

      const response = await patch(`${ticket.id}/status`, {
        status: 'OPEN',
        expectedCurrentStatus: 'CLOSED',
      }).expect(200);

      expect(response.body.updatedAt).toBe(ticket.updatedAt);
      expect(await readChanges(ticket.id)).toEqual([]);
    });

    it('lets only one of two simultaneous changes through', async () => {
      // Repeated, because the two requests do not always meet at the same point.
      for (let attempt = 0; attempt < 10; attempt += 1) {
        const { id } = await createTicket();

        const responses = await Promise.all(
          ['IN_PROGRESS', 'CLOSED'].map((status) =>
            patch(`${id}/status`, { status, expectedCurrentStatus: 'OPEN' }),
          ),
        );

        expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
        const conflict = responses.find((response) => response.status === 409)!;
        expect(conflict.body.code).toBe('TICKET_CHANGED_MEANWHILE');
        expect(await readChanges(id)).toHaveLength(1);
      }
    });
  });

  describe('assigning', () => {
    it('assigns, reassigns and unassigns, logging agent names once per change', async () => {
      const { id } = await createUnassignedTicket();
      await prisma.user.update({ where: { id: otherAgentId }, data: { name: 'Other Agent' } });

      await patch(`${id}/assignee`, { assigneeId: agentId }).expect(200);
      await patch(`${id}/assignee`, { assigneeId: agentId }).expect(200);
      await patch(`${id}/assignee`, { assigneeId: otherAgentId }).expect(200);
      await patch(`${id}/assignee`, { assigneeId: null }).expect(200);

      expect(await readChanges(id)).toMatchObject([
        { type: 'ASSIGNEE_CHANGED', previousValue: null, newValue: 'Test User' },
        { type: 'ASSIGNEE_CHANGED', previousValue: 'Test User', newValue: 'Other Agent' },
        { type: 'ASSIGNEE_CHANGED', previousValue: 'Other Agent', newValue: null },
      ]);
    });

    it('takes access away from the previous agent', async () => {
      const { id } = await createTicket({ assigneeId: agentId });

      await patch(`${id}/assignee`, { assigneeId: otherAgentId }).expect(200);

      const previous = await api().get(`/api/tickets/${id}`).set('Cookie', agentCookie).expect(200);
      expect(previous.body.permissions).toMatchObject({ canEdit: false, canComment: false });
      await patch(id, { title: 'Still mine' }, agentCookie).expect(403);
      await patch(id, { title: 'Mine now' }, otherAgentCookie).expect(200);
    });

    it('rejects an Admin or an unknown user as assignee', async () => {
      const { id } = await createUnassignedTicket();

      const admin = await patch(`${id}/assignee`, { assigneeId: adminId }).expect(422);
      const unknown = await patch(`${id}/assignee`, { assigneeId: UNKNOWN_ID }).expect(404);

      expect(admin.body.code).toBe('ASSIGNEE_IS_NOT_AGENT');
      expect(unknown.body.code).toBe('USER_NOT_FOUND');
      expect(await readTicket(id)).toMatchObject({ assigneeId: null });
      expect(await readChanges(id)).toEqual([]);
    });
  });

  describe('deleting', () => {
    it('removes the ticket together with its comments and activity', async () => {
      const { id } = await createTicket();
      await prisma.comment.create({ data: { ticketId: id, authorId: adminId, body: 'A note' } });

      await api().delete(`/api/tickets/${id}`).set('Cookie', adminCookie).expect(204);

      expect(await prisma.ticket.count()).toBe(0);
      expect(await prisma.comment.count()).toBe(0);
      expect(await prisma.activityEntry.count()).toBe(0);
      await api().delete(`/api/tickets/${id}`).set('Cookie', adminCookie).expect(404);
    });

    it('forbids deleting and assigning to an agent', async () => {
      const { id } = await createTicket({ assigneeId: agentId });

      const deletion = await api()
        .delete(`/api/tickets/${id}`)
        .set('Cookie', agentCookie)
        .expect(403);
      const assignment = await patch(
        `${id}/assignee`,
        { assigneeId: otherAgentId },
        agentCookie,
      ).expect(403);

      expect(deletion.body.code).toBe('ACTION_NOT_ALLOWED');
      expect(assignment.body.code).toBe('ACTION_NOT_ALLOWED');
      expect(await readTicket(id)).toMatchObject({ assigneeId: agentId });
      expect(await readChanges(id)).toEqual([]);
    });
  });

  describe("another agent's ticket", () => {
    it('can be read, with nothing allowed on it', async () => {
      const { id } = await createTicket({ assigneeId: otherAgentId });

      const response = await api().get(`/api/tickets/${id}`).set('Cookie', agentCookie).expect(200);
      const list = await api().get('/api/tickets').set('Cookie', agentCookie).expect(200);

      const readOnly = {
        allowedNextStatuses: [],
        permissions: { canEdit: false, canAssign: false, canDelete: false, canComment: false },
      };
      expect(ticketSchema.parse(response.body)).toMatchObject(readOnly);
      expect(ticketPageSchema.parse(list.body).items).toMatchObject([{ id, ...readOnly }]);
    });

    it('cannot be edited or moved by an agent, and nothing is saved', async () => {
      const { id } = await createTicket({ assigneeId: otherAgentId });
      const changeStatus = (status: string, expectedCurrentStatus: string) =>
        patch(`${id}/status`, { status, expectedCurrentStatus }, agentCookie);

      const responses = await Promise.all([
        patch(id, { title: 'Mine now' }, agentCookie),
        // Changes that would save nothing are refused all the same.
        patch(id, { title: newTicket.title }, agentCookie),
        changeStatus('IN_PROGRESS', 'OPEN'),
        changeStatus('OPEN', 'CLOSED'),
        changeStatus('CLOSED', 'RESOLVED'),
      ]);

      for (const response of responses) {
        expect(response.status).toBe(403);
        expect(response.body).toMatchObject({ code: 'ACTION_NOT_ALLOWED', details: null });
      }
      expect(await readTicket(id)).toMatchObject({ title: newTicket.title, status: 'OPEN' });
      expect(await readChanges(id)).toEqual([]);
    });

    it('is listed by filtering on its assignee, apart from "My tickets"', async () => {
      await createTicket({ title: 'Theirs', assigneeId: otherAgentId });
      await createTicket({ title: 'Mine', assigneeId: agentId });
      await createUnassignedTicket({ title: 'Nobody' });

      expect(await listTitles('', agentCookie)).toEqual(['Nobody', 'Mine', 'Theirs']);
      expect(await listTitles(`assigneeId=${otherAgentId}`, agentCookie)).toEqual(['Theirs']);
      expect(await listTitles('assigneeId=unassigned', agentCookie)).toEqual(['Nobody']);
      expect(await listTitles(`assigneeId=${agentId}`, agentCookie)).toEqual(['Mine']);
    });
  });

  describe('the list', () => {
    it('leaves out descriptions, which the single ticket still has', async () => {
      const { id } = await createTicket();

      const list = await api().get('/api/tickets').set('Cookie', adminCookie).expect(200);
      const single = await api().get(`/api/tickets/${id}`).set('Cookie', adminCookie).expect(200);

      expect(list.body.items[0]).not.toHaveProperty('description');
      expect(single.body.description).toBe(newTicket.description);
    });

    it('sorts titles alphabetically whatever their letter case, and still searches them', async () => {
      for (const title of ['banana', 'Cherry', 'apple', 'Zebra', 'Éclair']) {
        await createTicket({ title });
      }

      expect(await listTitles('sortBy=title&sortDirection=asc')).toEqual([
        'apple',
        'banana',
        'Cherry',
        'Éclair',
        'Zebra',
      ]);
      expect(await listTitles('search=CHER')).toEqual(['Cherry']);
      expect(await listTitles(`search=${encodeURIComponent('éCL')}`)).toEqual(['Éclair']);
    });
  });

  describe('paging through tied sort values', () => {
    it('shows every ticket exactly once, in id order', async () => {
      const ids = [1, 2, 3, 4, 5].map((n) => `00000000-0000-4000-8000-00000000000${n}`);
      // Saved in reverse, so that the storage order cannot pass for the expected one.
      for (const id of [...ids].reverse()) {
        await prisma.ticket.create({ data: { ...newTicket, id } });
      }

      const listedIds: string[] = [];
      for (const page of [1, 2, 3]) {
        const response = await api()
          .get(`/api/tickets?sortBy=priority&pageSize=2&page=${page}`)
          .set('Cookie', adminCookie)
          .expect(200);
        listedIds.push(...ticketPageSchema.parse(response.body).items.map((ticket) => ticket.id));
      }

      expect(listedIds).toEqual(ids);
    });
  });

  describe('listing', () => {
    beforeEach(async () => {
      await createTicket({ title: 'Alpha', priority: 'LOW', assigneeId: agentId });
      await createTicket({ title: 'Bravo', priority: 'URGENT', assigneeId: otherAgentId });
      await createUnassignedTicket({
        title: 'Charlie 100%',
        customerEmail: 'first_last@example.com',
      });
      const delta = await createTicket({ title: 'Delta', priority: 'HIGH', assigneeId: agentId });
      await patch(`${delta.id}/status`, {
        status: 'RESOLVED',
        expectedCurrentStatus: 'OPEN',
      }).expect(200);
    });

    it.each([
      ['', ['Delta', 'Charlie 100%', 'Bravo', 'Alpha']],
      ['status=RESOLVED', ['Delta']],
      [
        'status=OPEN,RESOLVED&sortBy=title&sortDirection=asc',
        ['Alpha', 'Bravo', 'Charlie 100%', 'Delta'],
      ],
      ['priority=URGENT', ['Bravo']],
      ['assigneeId=unassigned', ['Charlie 100%']],
      ['search=LPH', ['Alpha']],
      ['search=FIRST_LAST%40', ['Charlie 100%']],
      ['search=%25', ['Charlie 100%']],
      ['search=_', ['Charlie 100%']],
      ['search=%5C', []],
      ['sortBy=priority&sortDirection=desc', ['Bravo', 'Delta', 'Charlie 100%', 'Alpha']],
      ['sortBy=status&sortDirection=desc&pageSize=1', ['Delta']],
      ['sortBy=createdAt&sortDirection=asc', ['Alpha', 'Bravo', 'Charlie 100%', 'Delta']],
      ['sortBy=updatedAt&sortDirection=desc&pageSize=1', ['Delta']],
    ])('answers "%s"', async (queryString, expectedTitles) => {
      expect(await listTitles(queryString)).toEqual(expectedTitles);
    });

    it('combines filters, search, sorting and pagination', async () => {
      const response = await api()
        .get(
          `/api/tickets?assigneeId=${agentId}&status=OPEN,RESOLVED&search=a&sortBy=title&sortDirection=asc&page=2&pageSize=1`,
        )
        .set('Cookie', adminCookie)
        .expect(200);

      const page = ticketPageSchema.parse(response.body);
      expect(page).toMatchObject({ page: 2, pageSize: 1, totalItems: 2, totalPages: 2 });
      expect(page.items.map((ticket) => ticket.title)).toEqual(['Delta']);
    });

    it('shows an agent their own tickets when filtered on themselves', async () => {
      expect(await listTitles(`assigneeId=${agentId}`, agentCookie)).toEqual(['Delta', 'Alpha']);
    });

    it('does not fail on extreme parameters', async () => {
      for (const queryString of ['page=9007199254740991&pageSize=100', 'search=%00']) {
        const response = await api().get(`/api/tickets?${queryString}`).set('Cookie', adminCookie);

        expect([queryString, response.status < 500]).toEqual([queryString, true]);
      }
    });

    it('rejects invalid parameters', async () => {
      for (const queryString of ['status=LOST', 'sortBy=number', 'page=0', 'pageSize=101']) {
        await api().get(`/api/tickets?${queryString}`).set('Cookie', adminCookie).expect(400);
      }
    });
  });
});
