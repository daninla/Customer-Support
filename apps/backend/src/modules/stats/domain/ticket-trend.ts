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

/** Days without tickets are missing. A day is written as `2026-12-30`, in UTC. */
export type TicketCountByDay = ReadonlyMap<string, number>;

/** One entry per UTC day, oldest first, with zeros for quiet days. */
export function buildTicketTrend({
  createdCountByDay,
  resolvedCountByDay,
  lengthInDays,
  now,
}: {
  createdCountByDay: TicketCountByDay;
  resolvedCountByDay: TicketCountByDay;
  lengthInDays: number;
  now: Date;
}): TicketTrendResponse {
  const firstDay = getFirstDayOfTrend(lengthInDays, now).getTime();

  return Array.from({ length: lengthInDays }, (_, dayPosition) => {
    const date = toUtcDay(new Date(firstDay + dayPosition * MILLISECONDS_PER_DAY));
    return {
      date,
      createdCount: createdCountByDay.get(date) ?? 0,
      resolvedCount: resolvedCountByDay.get(date) ?? 0,
    };
  });
}
