import type { TicketStatus, TicketTrendResponse } from '@support-desk/shared';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/** A reopened ticket is no longer resolved, so only these count in the trend. */
export const STATUSES_THAT_COUNT_AS_RESOLVED: readonly TicketStatus[] = ['RESOLVED', 'CLOSED'];

/** Midnight UTC of the oldest day of a trend that ends today. */
export function getFirstDayOfTrend(lengthInDays: number, now: Date): Date {
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return new Date(startOfToday - (lengthInDays - 1) * MILLISECONDS_PER_DAY);
}

function toUtcDay(moment: Date): string {
  return moment.toISOString().slice(0, 10);
}

function countPerUtcDay(moments: readonly Date[]): Map<string, number> {
  const countByDay = new Map<string, number>();
  for (const moment of moments) {
    countByDay.set(toUtcDay(moment), (countByDay.get(toUtcDay(moment)) ?? 0) + 1);
  }
  return countByDay;
}

/**
 * One entry per UTC day, oldest first, with zeros for quiet days.
 * `resolvedAtMoments` holds one moment per resolved ticket: its latest move to Resolved.
 */
export function buildTicketTrend({
  createdAtMoments,
  resolvedAtMoments,
  lengthInDays,
  now,
}: {
  createdAtMoments: readonly Date[];
  resolvedAtMoments: readonly Date[];
  lengthInDays: number;
  now: Date;
}): TicketTrendResponse {
  const firstDay = getFirstDayOfTrend(lengthInDays, now).getTime();
  const createdCountByDay = countPerUtcDay(createdAtMoments);
  const resolvedCountByDay = countPerUtcDay(resolvedAtMoments);

  return Array.from({ length: lengthInDays }, (_, dayPosition) => {
    const date = toUtcDay(new Date(firstDay + dayPosition * MILLISECONDS_PER_DAY));
    return {
      date,
      createdCount: createdCountByDay.get(date) ?? 0,
      resolvedCount: resolvedCountByDay.get(date) ?? 0,
    };
  });
}
