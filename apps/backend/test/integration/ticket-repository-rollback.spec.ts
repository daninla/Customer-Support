import type { INestApplication } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaService } from '../../src/database/prisma.service.js';
import {
  TICKET_REPOSITORY,
  type TicketRepository,
} from '../../src/modules/tickets/domain/ticket.repository.js';
import { deleteAllRecords, saveUser, startTestApplication } from '../support/test-application.js';

// No user has this id, so the database refuses an activity entry that names it as the actor.
const unknownAdmin = { id: '00000000-0000-4000-8000-000000000000', role: 'ADMIN' } as const;
const FOREIGN_KEY_VIOLATION = { code: 'P2003' };

const newTicket = {
  title: 'Cannot export invoices',
  description: 'The export button does nothing.',
  priority: 'MEDIUM',
  customerName: 'Olena Koval',
  customerEmail: 'olena@example.com',
} as const;

describe('ticket repository when the activity write fails', () => {
  let application: INestApplication;
  let prisma: PrismaService;
  let ticketRepository: TicketRepository;

  beforeAll(async () => {
    application = await startTestApplication();
    prisma = application.get(PrismaService, { strict: false });
    ticketRepository = application.get<TicketRepository>(TICKET_REPOSITORY, { strict: false });
  });
  beforeEach(() => deleteAllRecords(application));
  afterAll(() => application.close());

  it('does not create the ticket', async () => {
    const agent = await saveUser(application, {
      email: 'agent@example.com',
      role: 'SUPPORT_AGENT',
    });

    await expect(
      ticketRepository.createAndLogActivity({ ...newTicket, assigneeId: agent.id }, unknownAdmin),
    ).rejects.toMatchObject(FOREIGN_KEY_VIOLATION);

    expect(await prisma.ticket.count()).toBe(0);
  });

  it('does not change the ticket', async () => {
    const { id } = await prisma.ticket.create({ data: newTicket });

    await expect(
      ticketRepository.changeStatusAndLogActivity({
        ticketId: id,
        previousStatus: 'OPEN',
        newStatus: 'IN_PROGRESS',
        changedBy: unknownAdmin,
      }),
    ).rejects.toMatchObject(FOREIGN_KEY_VIOLATION);

    expect((await prisma.ticket.findUniqueOrThrow({ where: { id } })).status).toBe('OPEN');
    expect(await prisma.activityEntry.count()).toBe(0);
  });
});
