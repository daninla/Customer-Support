import { describe, expect, it } from 'vitest';
import { buildTicketTrend, getFirstDayOfTrend } from './ticket-trend.js';

const now = new Date('2026-12-30T10:00:00.000Z');

describe('ticket trend', () => {
  it('starts at midnight UTC and counts today as one of the days', () => {
    expect(getFirstDayOfTrend(3, now)).toEqual(new Date('2026-12-28T00:00:00.000Z'));
  });

  it('returns every day oldest first, with zeros for days without tickets', () => {
    const trend = buildTicketTrend({
      createdCountByDay: new Map([['2026-12-28', 2]]),
      resolvedCountByDay: new Map([['2026-12-30', 1]]),
      lengthInDays: 3,
      now,
    });

    expect(trend).toEqual([
      { date: '2026-12-28', createdCount: 2, resolvedCount: 0 },
      { date: '2026-12-29', createdCount: 0, resolvedCount: 0 },
      { date: '2026-12-30', createdCount: 0, resolvedCount: 1 },
    ]);
  });
});
