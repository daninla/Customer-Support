import { createTicketRequestSchema, createUserRequestSchema } from '@support-desk/shared';
import { describe, expect, it } from 'vitest';

const validTicket = {
  title: 'Cannot export invoices',
  description: 'The export button does nothing.',
  customerName: 'Olena Koval',
  customerEmail: 'olena@example.com',
};
const validUser = {
  name: 'Olena Koval',
  email: 'olena@example.com',
  password: 'long-enough',
  role: 'SUPPORT_AGENT',
};

describe('length limits', () => {
  it.each([
    ['title', 200],
    ['description', 10_000],
    ['customerName', 100],
  ])('limits the ticket %s to %i characters', (field, maximumLength) => {
    const withLength = (length: number) => ({ ...validTicket, [field]: 'a'.repeat(length) });

    expect(createTicketRequestSchema.safeParse(withLength(maximumLength)).success).toBe(true);
    expect(createTicketRequestSchema.safeParse(withLength(maximumLength + 1)).success).toBe(false);
  });

  it('limits the user name to 100 characters', () => {
    const withLength = (length: number) => ({ ...validUser, name: 'a'.repeat(length) });

    expect(createUserRequestSchema.safeParse(withLength(100)).success).toBe(true);
    expect(createUserRequestSchema.safeParse(withLength(101)).success).toBe(false);
  });
});
