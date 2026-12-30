import { describe, expect, it } from 'vitest';
import { buildTicketTrend, getFirstDayOfTrend } from './ticket-trend.js';

const now = new Date('2026-12-30T10:00:00.000Z');

describe('ticket trend', () => {
  it('starts at midnight UTC and counts today as one of the days', () => {
    expect(getFirstDayOfTrend(3, now)).toEqual(new Date('2026-12-28T00:00:00.000Z'));
  });

  it('returns every day oldest first, with zeros for days without tickets', () => {
    const trend = buildTicketTrend({
      createdAtMoments: [new Date('2026-12-28T00:00:00.000Z')],
      resolvedAtMoments: [new Date('2026-12-30T09:00:00.000Z')],
      lengthInDays: 3,
      now,
    });

    expect(trend).toEqual([
      { date: '2026-12-28', createdCount: 1, resolvedCount: 0 },
      { date: '2026-12-29', createdCount: 0, resolvedCount: 0 },
      { date: '2026-12-30', createdCount: 0, resolvedCount: 1 },
    ]);
  });

  it('splits days at midnight UTC', () => {
    const trend = buildTicketTrend({
      createdAtMoments: [
        new Date('2026-12-29T23:59:59.999Z'),
        new Date('2026-12-30T00:00:00.000Z'),
      ],
      resolvedAtMoments: [],
      lengthInDays: 2,
      now,
    });

    expect(trend.map((day) => day.createdCount)).toEqual([1, 1]);
  });
});
