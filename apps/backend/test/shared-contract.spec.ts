import {
  assignTicketRequestSchema,
  changeTicketStatusRequestSchema,
  createTicketRequestSchema,
  listTicketsQuerySchema,
  loginRequestSchema,
  newPasswordSchema,
  ticketIdParamsSchema,
  updateTicketRequestSchema,
  userIdParamsSchema,
} from '@support-desk/shared';
import { describe, expect, it } from 'vitest';

describe('API contract', () => {
  it('trims and lower-cases emails', () => {
    const credentials = loginRequestSchema.parse({
      email: '  Admin@Example.COM ',
      password: 'secret',
    });

    expect(credentials.email).toBe('admin@example.com');
  });

  it('lower-cases the ids of a request, so that they compare equal to stored ids', () => {
    const storedId = '3f0c9a52-7b1e-4c8d-9a6f-2d5e8b4c1a70';
    const upperCaseId = storedId.toUpperCase();
    const newTicket = {
      title: 'Title',
      description: 'Description',
      customerName: 'Customer',
      customerEmail: 'customer@example.com',
      assigneeId: upperCaseId,
    };

    expect(createTicketRequestSchema.parse(newTicket).assigneeId).toBe(storedId);
    expect(assignTicketRequestSchema.parse({ assigneeId: upperCaseId }).assigneeId).toBe(storedId);
    expect(listTicketsQuerySchema.parse({ assigneeId: upperCaseId }).assigneeId).toBe(storedId);
    expect(ticketIdParamsSchema.parse({ ticketId: upperCaseId }).ticketId).toBe(storedId);
    expect(userIdParamsSchema.parse({ userId: upperCaseId }).userId).toBe(storedId);
  });

  it('limits passwords to 72 bytes, not 72 characters', () => {
    expect(newPasswordSchema.safeParse('a'.repeat(72)).success).toBe(true);
    expect(newPasswordSchema.safeParse('a'.repeat(73)).success).toBe(false);
    expect(newPasswordSchema.safeParse('ї'.repeat(37)).success).toBe(false);
  });

  it('rejects a password of only whitespace, without trimming other passwords', () => {
    expect(newPasswordSchema.safeParse(' '.repeat(8)).success).toBe(false);
    expect(newPasswordSchema.safeParse('\t\n'.repeat(4)).success).toBe(false);
    expect(newPasswordSchema.parse('  secret  ')).toBe('  secret  ');
  });

  it('changes only the fields that a ticket update names', () => {
    expect(updateTicketRequestSchema.parse({ title: 'New title' })).toEqual({ title: 'New title' });
  });

  it('rejects a ticket update that changes nothing', () => {
    expect(updateTicketRequestSchema.safeParse({}).success).toBe(false);
    expect(updateTicketRequestSchema.safeParse({ status: 'CLOSED' }).success).toBe(false);
  });

  it('creates a ticket with medium priority unless told otherwise', () => {
    const ticket = createTicketRequestSchema.parse({
      title: 'Title',
      description: 'Description',
      customerName: 'Customer',
      customerEmail: 'customer@example.com',
    });

    expect(ticket.priority).toBe('MEDIUM');
  });

  it('requires the status the client saw when changing status', () => {
    expect(changeTicketStatusRequestSchema.safeParse({ status: 'RESOLVED' }).success).toBe(false);
  });

  it('accepts one or several comma-separated statuses in the ticket list', () => {
    expect(listTicketsQuerySchema.parse({ status: 'OPEN' }).status).toEqual(['OPEN']);
    expect(listTicketsQuerySchema.parse({ status: 'OPEN,IN_PROGRESS' }).status).toEqual([
      'OPEN',
      'IN_PROGRESS',
    ]);
    expect(listTicketsQuerySchema.safeParse({ status: 'OPEN,DONE' }).success).toBe(false);
  });

  it('fills in paging and sorting and ignores an empty search', () => {
    expect(listTicketsQuerySchema.parse({ search: '  ' })).toEqual({
      search: undefined,
      sortBy: 'createdAt',
      sortDirection: 'desc',
      page: 1,
      pageSize: 20,
    });
  });
});
