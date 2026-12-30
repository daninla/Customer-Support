import { describe, expect, it } from 'vitest';
import { describeDetailsChange } from './ticket-activity.js';
import type { Ticket } from './ticket.js';

const savedTicket: Ticket = {
  id: 'ticket',
  number: 1,
  title: 'Old title',
  description: 'Old description',
  status: 'OPEN',
  priority: 'MEDIUM',
  customerName: 'Customer',
  customerEmail: 'customer@example.com',
  assignee: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('activity of an edit', () => {
  it('records nothing when every value stays the same', () => {
    const change = describeDetailsChange(savedTicket, { title: 'Old title', priority: 'MEDIUM' });

    expect(change).toEqual({ changedDetails: {}, activityEntries: [] });
  });

  it('records priority with both values and names the other changed fields', () => {
    const change = describeDetailsChange(savedTicket, {
      title: 'New title',
      description: 'Old description',
      customerName: 'New customer',
      priority: 'URGENT',
    });

    expect(change.changedDetails).toEqual({
      title: 'New title',
      customerName: 'New customer',
      priority: 'URGENT',
    });
    expect(change.activityEntries).toEqual([
      { type: 'PRIORITY_CHANGED', previousValue: 'MEDIUM', newValue: 'URGENT' },
      { type: 'DETAILS_UPDATED', previousValue: null, newValue: 'title, customerName' },
    ]);
  });
});
