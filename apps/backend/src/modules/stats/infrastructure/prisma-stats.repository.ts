import { Injectable } from '@nestjs/common';
import {
  ticketPrioritySchema,
  ticketStatusSchema,
  type AgentWorkloadListResponse,
} from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { onlyTicketsCountedFor } from '../../../database/only-tickets-counted-for.js';
import { PrismaService } from '../../../database/prisma.service.js';
import type { Prisma } from '../../../generated/client.js';
import type { RecentActivityEntry } from '../domain/recent-activity.js';
import type { StatsRepository } from '../domain/stats.repository.js';
import {
  ACTIVE_STATUSES,
  type CountByPriority,
  type CountByStatus,
} from '../domain/ticket-counts.js';
import { STATUSES_THAT_COUNT_AS_RESOLVED } from '../domain/ticket-trend.js';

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

  async findCreationMomentsSince(since: Date, user: CurrentUser): Promise<Date[]> {
    const tickets = await this.prisma.ticket.findMany({
      where: { AND: [onlyTicketsCountedFor(user), { createdAt: { gte: since } }] },
      select: { createdAt: true },
    });
    return tickets.map((ticket) => ticket.createdAt);
  }

  async findLatestResolutionMomentsSince(since: Date, user: CurrentUser): Promise<Date[]> {
    const isMoveToResolved = {
      type: 'STATUS_CHANGED',
      newValue: 'RESOLVED',
    } satisfies Prisma.ActivityEntryWhereInput;

    const tickets = await this.prisma.ticket.findMany({
      where: {
        AND: [
          onlyTicketsCountedFor(user),
          {
            status: { in: [...STATUSES_THAT_COUNT_AS_RESOLVED] },
            activityEntries: { some: { ...isMoveToResolved, createdAt: { gte: since } } },
          },
        ],
      },
      select: {
        activityEntries: {
          where: isMoveToResolved,
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
      },
    });
    return tickets.flatMap((ticket) => ticket.activityEntries.map((entry) => entry.createdAt));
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
