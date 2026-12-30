import type { TicketPriority, TicketStatus } from '@support-desk/shared';
import { DEMO_ADMIN, DEMO_AGENTS, type DemoAccount } from './demo-accounts.js';
import type { TicketPlan } from './ticket-plans.js';

/** One thing that happens to a ticket after it was created. */
export type TicketHistoryStep =
  | { kind: 'ASSIGN'; actor: DemoAccount; assignee: DemoAccount | null }
  | { kind: 'CHANGE_STATUS'; actor: DemoAccount; status: TicketStatus }
  | { kind: 'CHANGE_PRIORITY'; actor: DemoAccount; priority: TicketPriority }
  | { kind: 'UPDATE_DESCRIPTION'; actor: DemoAccount }
  | { kind: 'COMMENT'; actor: DemoAccount };

export interface TicketHistory {
  creator: DemoAccount;
  initialAssignee: DemoAccount | null;
  steps: TicketHistoryStep[];
}

/**
 * Invents a believable history that ends in the planned status and assignee. The ticket position
 * only varies which extras happen, so the result is the same on every run.
 * Agents act only while the ticket is theirs and only along their allowed transitions.
 */
export function planTicketHistory(
  plan: TicketPlan,
  ticketPosition: number,
  finalPriority: TicketPriority,
): TicketHistory {
  const { finalStatus, finalAssignee } = plan;
  // An unassigned ticket that was worked on had an agent who was later taken off it.
  const workingAgent =
    finalAssignee ?? (finalStatus === 'OPEN' ? null : DEMO_AGENTS[ticketPosition % 4]!);
  const worker = workingAgent ?? DEMO_ADMIN;

  const isCreatedByAgent = workingAgent !== null && ticketPosition % 3 === 0;
  const isAssignedAfterCreation = workingAgent !== null && ticketPosition % 3 === 1;
  const isReassigned = workingAgent !== null && ticketPosition % 11 === 2;
  const previousAgent = DEMO_AGENTS.find((agent) => agent.id !== workingAgent?.id)!;

  const creator = isCreatedByAgent && !isReassigned ? workingAgent : DEMO_ADMIN;
  let initialAssignee = workingAgent;
  const steps: TicketHistoryStep[] = [];

  if (isReassigned) {
    initialAssignee = previousAgent;
    steps.push({ kind: 'ASSIGN', actor: DEMO_ADMIN, assignee: workingAgent });
  } else if (isAssignedAfterCreation) {
    initialAssignee = null;
    steps.push({ kind: 'ASSIGN', actor: DEMO_ADMIN, assignee: workingAgent });
  }

  if (ticketPosition % 7 === 3) {
    steps.push({ kind: 'CHANGE_PRIORITY', actor: worker, priority: finalPriority });
  }
  if (ticketPosition % 9 === 4) steps.push({ kind: 'UPDATE_DESCRIPTION', actor: worker });

  if (finalStatus === 'OPEN') {
    if (ticketPosition % 4 === 1) steps.push({ kind: 'COMMENT', actor: worker });
    return { creator, initialAssignee, steps };
  }

  const moveTo = (status: TicketStatus): TicketHistoryStep => ({
    kind: 'CHANGE_STATUS',
    actor: worker,
    status,
  });

  steps.push(moveTo('IN_PROGRESS'), { kind: 'COMMENT', actor: worker });

  if (finalStatus === 'IN_PROGRESS') {
    if (ticketPosition % 2 === 0) {
      steps.push(moveTo('RESOLVED'), moveTo('IN_PROGRESS'), { kind: 'COMMENT', actor: worker });
    }
  } else {
    steps.push(moveTo('RESOLVED'));
    if (finalStatus === 'CLOSED') {
      steps.push(moveTo('CLOSED'));
      // Closed tickets still accept comments.
      if (ticketPosition % 2 === 0) steps.push({ kind: 'COMMENT', actor: DEMO_ADMIN });
    }
  }

  if (finalAssignee === null) {
    steps.push({ kind: 'ASSIGN', actor: DEMO_ADMIN, assignee: null });
  }

  return { creator, initialAssignee, steps };
}
