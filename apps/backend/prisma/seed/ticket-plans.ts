import type { TicketStatus } from '@support-desk/shared';
import { DEMO_AGENTS, type DemoAccount } from './demo-accounts.js';

/** Where a seeded ticket ends up. Its history is built to lead there. */
export interface TicketPlan {
  finalStatus: TicketStatus;
  finalAssignee: DemoAccount | null;
}

function plansFor(
  finalAssignee: DemoAccount | null,
  ticketCountByStatus: Partial<Record<TicketStatus, number>>,
): TicketPlan[] {
  return Object.entries(ticketCountByStatus).flatMap(([status, ticketCount]) =>
    Array.from({ length: ticketCount }, () => ({
      finalStatus: status as TicketStatus,
      finalAssignee,
    })),
  );
}

const [busiestAgent, ...otherAgents] = DEMO_AGENTS;

export const TICKET_PLANS: readonly TicketPlan[] = [
  // More than 20 open tickets for one agent, so that "Show more" on the board can be checked.
  ...plansFor(busiestAgent, { OPEN: 23, IN_PROGRESS: 3, RESOLVED: 2, CLOSED: 2 }),
  ...otherAgents.flatMap((agent) =>
    plansFor(agent, { OPEN: 2, IN_PROGRESS: 2, RESOLVED: 2, CLOSED: 2 }),
  ),
  ...plansFor(null, { OPEN: 5, IN_PROGRESS: 1 }),
];
