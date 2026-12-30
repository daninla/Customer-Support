import type { ActivityType, TicketPriority, TicketStatus } from '@support-desk/shared';
import { planTicketHistory } from './ticket-history-steps.js';
import { TICKET_PLANS, type TicketPlan } from './ticket-plans.js';
import { COMMENT_TEXTS, CUSTOMERS, TICKET_PROBLEMS } from './ticket-texts.js';

const PRIORITIES: readonly TicketPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const FIRST_TICKET_NUMBER = 1001;
const DAYS_WITH_TICKETS = 29;
const MILLISECONDS_PER_MINUTE = 60_000;
const MILLISECONDS_PER_DAY = 24 * 60 * MILLISECONDS_PER_MINUTE;

export interface SeedTicket {
  id: string;
  number: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  customerName: string;
  customerEmail: string;
  assigneeId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SeedComment {
  id: string;
  body: string;
  ticketId: string;
  authorId: string;
  createdAt: Date;
}

export interface SeedActivityEntry {
  id: string;
  type: ActivityType;
  previousValue: string | null;
  newValue: string | null;
  ticketId: string;
  actorId: string;
  createdAt: Date;
}

export interface SeedDataset {
  tickets: SeedTicket[];
  comments: SeedComment[];
  activityEntries: SeedActivityEntry[];
}

/** A valid version 4 UUID that is the same on every run. */
function seedId(recordKind: 2 | 3 | 4, sequenceNumber: number): string {
  return `${recordKind}0000000-0000-4000-8000-${String(sequenceNumber).padStart(12, '0')}`;
}

/** One of the 29 days before today, during working hours, so nothing is ever in the future. */
function creationDate(ticketPosition: number, startOfToday: number): Date {
  const daysAgo = 1 + ((ticketPosition * 17) % DAYS_WITH_TICKETS);
  const minutesAfterMidnight = 7 * 60 + ((ticketPosition * 47) % (10 * 60));
  return new Date(
    startOfToday - daysAgo * MILLISECONDS_PER_DAY + minutesAfterMidnight * MILLISECONDS_PER_MINUTE,
  );
}

function buildTicketWithHistory(plan: TicketPlan, ticketPosition: number, startOfToday: number) {
  const ticketId = seedId(2, ticketPosition + 1);
  const problem = TICKET_PROBLEMS[ticketPosition % TICKET_PROBLEMS.length]!;
  const customer = CUSTOMERS[ticketPosition % CUSTOMERS.length]!;
  const finalPriority = PRIORITIES[(ticketPosition * 3) % PRIORITIES.length]!;
  const { creator, initialAssignee, steps } = planTicketHistory(
    plan,
    ticketPosition,
    finalPriority,
  );
  const isPriorityChangedLater = steps.some((step) => step.kind === 'CHANGE_PRIORITY');
  const createdAt = creationDate(ticketPosition, startOfToday);
  // Later events are spread evenly between the creation and the last midnight.
  const timeBetweenSteps = Math.floor((startOfToday - createdAt.getTime()) / (steps.length + 1));

  const ticket: SeedTicket = {
    id: ticketId,
    number: 0,
    title: problem.title,
    description: problem.description,
    status: 'OPEN',
    priority: isPriorityChangedLater
      ? PRIORITIES[(PRIORITIES.indexOf(finalPriority) + 1) % PRIORITIES.length]!
      : finalPriority,
    customerName: customer.name,
    customerEmail: customer.email,
    assigneeId: initialAssignee?.id ?? null,
    createdAt,
    updatedAt: createdAt,
  };
  let assigneeName = initialAssignee?.name ?? null;
  const comments: SeedComment[] = [];
  const activityEntries: SeedActivityEntry[] = [];

  function logActivity(
    type: ActivityType,
    actorId: string,
    occurredAt: Date,
    previousValue: string | null = null,
    newValue: string | null = null,
  ): void {
    const sequenceNumber = (ticketPosition + 1) * 100 + activityEntries.length;
    activityEntries.push({
      id: seedId(4, sequenceNumber),
      type,
      previousValue,
      newValue,
      ticketId,
      actorId,
      createdAt: occurredAt,
    });
  }

  logActivity('TICKET_CREATED', creator.id, createdAt);

  steps.forEach((step, stepPosition) => {
    const occurredAt = new Date(createdAt.getTime() + timeBetweenSteps * (stepPosition + 1));
    const actorId = step.actor.id;

    // A comment does not touch the ticket row, so it leaves `updatedAt` as it was.
    if (step.kind === 'COMMENT') {
      comments.push({
        id: seedId(3, (ticketPosition + 1) * 100 + comments.length),
        body: COMMENT_TEXTS[(ticketPosition + comments.length) % COMMENT_TEXTS.length]!,
        ticketId,
        authorId: actorId,
        createdAt: occurredAt,
      });
      logActivity('COMMENT_ADDED', actorId, occurredAt);
      return;
    }

    ticket.updatedAt = occurredAt;
    switch (step.kind) {
      case 'ASSIGN': {
        const newAssigneeName = step.assignee?.name ?? null;
        logActivity('ASSIGNEE_CHANGED', actorId, occurredAt, assigneeName, newAssigneeName);
        ticket.assigneeId = step.assignee?.id ?? null;
        assigneeName = newAssigneeName;
        break;
      }
      case 'CHANGE_STATUS':
        logActivity('STATUS_CHANGED', actorId, occurredAt, ticket.status, step.status);
        ticket.status = step.status;
        break;
      case 'CHANGE_PRIORITY':
        logActivity('PRIORITY_CHANGED', actorId, occurredAt, ticket.priority, step.priority);
        ticket.priority = step.priority;
        break;
      case 'UPDATE_DESCRIPTION':
        logActivity('DETAILS_UPDATED', actorId, occurredAt, null, 'description');
        break;
    }
  });

  return { ticket, comments, activityEntries };
}

/** Everything the seed writes besides the users. Depends only on the current UTC day. */
export function buildSeedDataset(now: Date): SeedDataset {
  const startOfToday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const builtTickets = TICKET_PLANS.map((plan, ticketPosition) =>
    buildTicketWithHistory(plan, ticketPosition, startOfToday),
  );

  const ticketsOldestFirst = builtTickets
    .map(({ ticket }) => ticket)
    .sort((first, second) => first.createdAt.getTime() - second.createdAt.getTime());
  ticketsOldestFirst.forEach((ticket, position) => {
    ticket.number = FIRST_TICKET_NUMBER + position;
  });

  return {
    tickets: ticketsOldestFirst,
    comments: builtTickets.flatMap(({ comments }) => comments),
    activityEntries: builtTickets.flatMap(({ activityEntries }) => activityEntries),
  };
}
