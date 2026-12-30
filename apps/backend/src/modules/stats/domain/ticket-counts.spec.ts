import { describe, expect, it } from 'vitest';
import { summarizeTicketCounts } from './ticket-counts.js';

const countByStatus = { OPEN: 4, IN_PROGRESS: 3, RESOLVED: 2, CLOSED: 1 };

describe('summarizeTicketCounts', () => {
  it('gives an Admin the unassigned card', () => {
    expect(summarizeTicketCounts(countByStatus, 5, 'ADMIN')).toEqual({
      role: 'ADMIN',
      totalCount: 10,
      openCount: 4,
      inProgressCount: 3,
      resolvedCount: 2,
      unassignedCount: 5,
    });
  });

  it('counts only Open and In Progress tickets as assigned to an agent', () => {
    expect(summarizeTicketCounts(countByStatus, 0, 'SUPPORT_AGENT')).toMatchObject({
      role: 'SUPPORT_AGENT',
      totalCount: 10,
      assignedToMeCount: 7,
    });
  });
});
