import { Injectable } from '@nestjs/common';
import {
  ticketPrioritySchema,
  ticketStatusSchema,
  type AgentWorkloadListResponse,
} from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { PrismaService } from '../../../database/prisma.service.js';
import { Prisma } from '../../../generated/client.js';
import type { RecentActivityEntry } from '../domain/recent-activity.js';
import type { StatsRepository } from '../domain/stats.repository.js';
import {
  ACTIVE_STATUSES,
  type CountByPriority,
  type CountByStatus,
} from '../domain/ticket-counts.js';
import { STATUSES_THAT_COUNT_AS_RESOLVED, type TicketCountByDay } from '../domain/ticket-trend.js';
import { onlyTicketsCountedFor, onlyTicketsCountedForInSql } from './only-tickets-counted-for.js';

/** The database returns only groups that have tickets; the dashboard needs every value. */
function countForEveryValue<Value extends string>(
  everyValue: readonly Value[],
  groups: { value: Value; ticketCount: number }[],
): Record<Value, number> {
  return Object.fromEntries(
    everyValue.map((value) => [
      value,
      groups.find((group) => group.value === value)?.ticketCount ?? 0,
    ]),
  ) as Record<Value, number>;
}

interface DayCountRow {
  day: string;
  ticketCount: number;
}

function toCountByDay(rows: DayCountRow[]): TicketCountByDay {
  return new Map(rows.map((row) => [row.day, row.ticketCount]));
}

@Injectable()
export class PrismaStatsRepository implements StatsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async countByStatus(user: CurrentUser): Promise<CountByStatus> {
    const groups = await this.prisma.ticket.groupBy({
      by: ['status'],
      where: onlyTicketsCountedFor(user),
      _count: { _all: true },
    });
    return countForEveryValue(
      ticketStatusSchema.options,
      groups.map((group) => ({ value: group.status, ticketCount: group._count._all })),
    );
  }

  async countByPriority(user: CurrentUser): Promise<CountByPriority> {
    const groups = await this.prisma.ticket.groupBy({
      by: ['priority'],
      where: onlyTicketsCountedFor(user),
      _count: { _all: true },
    });
    return countForEveryValue(
      ticketPrioritySchema.options,
      groups.map((group) => ({ value: group.priority, ticketCount: group._count._all })),
    );
  }

  countUnassignedActive(user: CurrentUser): Promise<number> {
    return this.prisma.ticket.count({
      where: {
        AND: [
          onlyTicketsCountedFor(user),
          { assigneeId: null, status: { in: [...ACTIVE_STATUSES] } },
        ],
      },
    });
  }

  // The columns hold UTC without a time zone, so their date part already is the UTC day.
  async countCreatedPerDaySince(since: Date, user: CurrentUser): Promise<TicketCountByDay> {
    const rows = await this.prisma.$queryRaw<DayCountRow[]>`
      SELECT to_char(ticket."createdAt", 'YYYY-MM-DD') AS "day", count(*)::int AS "ticketCount"
      FROM "Ticket" AS ticket
      WHERE ticket."createdAt" >= ${since.toISOString()}::timestamp
        AND ${onlyTicketsCountedForInSql(user)}
      GROUP BY "day"
    `;
    return toCountByDay(rows);
  }

  async countResolvedPerDaySince(since: Date, user: CurrentUser): Promise<TicketCountByDay> {
    const rows = await this.prisma.$queryRaw<DayCountRow[]>`
      SELECT to_char("resolvedAt", 'YYYY-MM-DD') AS "day", count(*)::int AS "ticketCount"
      FROM (
        SELECT max(entry."createdAt") AS "resolvedAt"
        FROM "ActivityEntry" AS entry
        JOIN "Ticket" AS ticket ON ticket."id" = entry."ticketId"
        WHERE entry."type" = 'STATUS_CHANGED'
          AND entry."newValue" = 'RESOLVED'
          -- Older moves cannot be the latest one of a ticket that also has a recent one.
          AND entry."createdAt" >= ${since.toISOString()}::timestamp
          AND ticket."status"::text IN (${Prisma.join([...STATUSES_THAT_COUNT_AS_RESOLVED])})
          AND ${onlyTicketsCountedForInSql(user)}
        GROUP BY entry."ticketId"
      ) AS latest_resolution
      GROUP BY "day"
    `;
    return toCountByDay(rows);
  }

  findRecentActivity(limit: number, user: CurrentUser): Promise<RecentActivityEntry[]> {
    return this.prisma.activityEntry.findMany({
      where: { ticket: onlyTicketsCountedFor(user) },
      select: {
        id: true,
        type: true,
        previousValue: true,
        newValue: true,
        actor: { select: { id: true, name: true } },
        createdAt: true,
        ticket: { select: { id: true, number: true, title: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
  }

  async findAgentWorkload(): Promise<AgentWorkloadListResponse> {
    const agents = await this.prisma.user.findMany({
      where: { role: 'SUPPORT_AGENT' },
      select: {
        id: true,
        name: true,
        email: true,
        _count: {
          select: { assignedTickets: { where: { status: { in: [...ACTIVE_STATUSES] } } } },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return agents.map(({ _count, ...agent }) => ({
      agent,
      activeTicketCount: _count.assignedTickets,
    }));
  }
}
