import { Injectable } from '@nestjs/common';
import type { ListTicketsQuery } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import { PrismaService } from '../../../database/prisma.service.js';
import { Prisma } from '../../../generated/client.js';
import { describeDetailsChange, type NewActivityEntry } from '../domain/ticket-activity.js';
import { getTicketVisibility } from '../domain/ticket-permissions.js';
import { TicketChangedMeanwhileError, TicketNotFoundError } from '../domain/ticket.errors.js';
import type {
  NewTicket,
  TicketAssignment,
  TicketDetailsChange,
  TicketRepository,
  TicketStatusChange,
} from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';

const TICKET_FIELDS = {
  id: true,
  number: true,
  title: true,
  description: true,
  status: true,
  priority: true,
  customerName: true,
  customerEmail: true,
  assignee: { select: { id: true, name: true } },
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.TicketSelect;

function onlyTicketsVisibleTo(user: CurrentUser): Prisma.TicketWhereInput {
  const visibility = getTicketVisibility(user);
  return visibility.scope === 'ALL_TICKETS' ? {} : { assigneeId: visibility.assigneeId };
}

// Prisma passes these on to `LIKE` as wildcards, but the user means the characters themselves.
function escapeLikeWildcards(searchText: string): string {
  return searchText.replace(/[\\%_]/g, '\\$&');
}

function onlyTicketsMatching({
  status,
  priority,
  assigneeId,
  search,
}: ListTicketsQuery): Prisma.TicketWhereInput {
  const containsSearchText = search
    ? { contains: escapeLikeWildcards(search), mode: 'insensitive' as const }
    : undefined;
  return {
    status: status && { in: status },
    priority,
    assigneeId: assigneeId === 'unassigned' ? null : assigneeId,
    OR: containsSearchText && [
      { title: containsSearchText },
      { customerEmail: containsSearchText },
    ],
  };
}

@Injectable()
export class PrismaTicketRepository implements TicketRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPageVisibleToUser(query: ListTicketsQuery, user: CurrentUser) {
    // `AND` keeps both conditions: a filter by assignee must never replace the visibility rule.
    const where = { AND: [onlyTicketsVisibleTo(user), onlyTicketsMatching(query)] };

    const [tickets, totalCount] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        select: TICKET_FIELDS,
        // The id makes the order complete, so that pages do not overlap.
        orderBy: [{ [query.sortBy]: query.sortDirection }, { id: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.ticket.count({ where }),
    ]);
    return { tickets, totalCount };
  }

  findVisibleToUser(ticketId: string, user: CurrentUser): Promise<Ticket | null> {
    return this.prisma.ticket.findFirst({
      where: { AND: [{ id: ticketId }, onlyTicketsVisibleTo(user)] },
      select: TICKET_FIELDS,
    });
  }

  createAndLogActivity(newTicket: NewTicket, createdBy: CurrentUser): Promise<Ticket> {
    // A nested write is one transaction.
    return this.prisma.ticket.create({
      data: {
        ...newTicket,
        activityEntries: { create: { type: 'TICKET_CREATED', actorId: createdBy.id } },
      },
      select: TICKET_FIELDS,
    });
  }

  updateDetailsAndLogActivity({
    ticketId,
    requestedDetails,
    changedBy,
  }: TicketDetailsChange): Promise<Ticket> {
    return this.changeLockedTicket(ticketId, changedBy, async (transaction, lockedTicket) => {
      const { changedDetails, activityEntries } = describeDetailsChange(
        lockedTicket,
        requestedDetails,
      );
      if (activityEntries.length === 0) return lockedTicket;

      return this.saveChange(transaction, ticketId, changedBy, changedDetails, activityEntries);
    });
  }

  changeStatusAndLogActivity({
    ticketId,
    previousStatus,
    newStatus,
    changedBy,
  }: TicketStatusChange): Promise<Ticket> {
    return this.changeLockedTicket(ticketId, changedBy, async (transaction, lockedTicket) => {
      if (lockedTicket.status === newStatus) return lockedTicket;
      // Somebody was faster between the moment the status was read and this lock.
      if (lockedTicket.status !== previousStatus) {
        throw new TicketChangedMeanwhileError(lockedTicket);
      }

      return this.saveChange(transaction, ticketId, changedBy, { status: newStatus }, [
        { type: 'STATUS_CHANGED', previousValue: previousStatus, newValue: newStatus },
      ]);
    });
  }

  assignAndLogActivity({ ticketId, newAssignee, changedBy }: TicketAssignment): Promise<Ticket> {
    return this.changeLockedTicket(ticketId, changedBy, async (transaction, lockedTicket) => {
      const newAssigneeId = newAssignee?.id ?? null;
      if ((lockedTicket.assignee?.id ?? null) === newAssigneeId) return lockedTicket;

      return this.saveChange(
        transaction,
        ticketId,
        changedBy,
        { assigneeId: newAssigneeId },
        // Names, not ids, so that history stays readable on its own.
        [
          {
            type: 'ASSIGNEE_CHANGED',
            previousValue: lockedTicket.assignee?.name ?? null,
            newValue: newAssignee?.name ?? null,
          },
        ],
      );
    });
  }

  delete(ticketId: string, deletedBy: CurrentUser): Promise<void> {
    return this.changeLockedTicket(ticketId, deletedBy, async (transaction) => {
      await transaction.ticket.delete({ where: { id: ticketId }, select: { id: true } });
    });
  }

  /** Runs a change while nobody else can change the same ticket. */
  private changeLockedTicket<Result>(
    ticketId: string,
    user: CurrentUser,
    change: (transaction: Prisma.TransactionClient, lockedTicket: Ticket) => Promise<Result>,
  ): Promise<Result> {
    return this.prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT "id" FROM "Ticket" WHERE "id" = ${ticketId}::uuid FOR UPDATE`;
      // Read after the lock, so that these values cannot be out of date.
      const lockedTicket = await transaction.ticket.findFirst({
        where: { AND: [{ id: ticketId }, onlyTicketsVisibleTo(user)] },
        select: TICKET_FIELDS,
      });
      if (!lockedTicket) throw new TicketNotFoundError();

      return change(transaction, lockedTicket);
    });
  }

  private async saveChange(
    transaction: Prisma.TransactionClient,
    ticketId: string,
    changedBy: CurrentUser,
    changedColumns: Prisma.TicketUncheckedUpdateInput,
    activityEntries: NewActivityEntry[],
  ): Promise<Ticket> {
    await transaction.activityEntry.createMany({
      data: activityEntries.map((entry) => ({ ...entry, ticketId, actorId: changedBy.id })),
    });
    return transaction.ticket.update({
      where: { id: ticketId },
      data: changedColumns,
      select: TICKET_FIELDS,
    });
  }
}
