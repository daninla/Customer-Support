import { describe, expect, it, vi } from 'vitest';
import {
  StatusTransitionNotAllowedError,
  TicketChangedMeanwhileError,
  TicketNotFoundError,
} from '../domain/ticket.errors.js';
import type { TicketRepository } from '../domain/ticket.repository.js';
import type { Ticket } from '../domain/ticket.js';
import { ChangeTicketStatusUseCase } from './change-ticket-status.use-case.js';

const agent = { id: 'agent', role: 'SUPPORT_AGENT' } as const;

function setUp(savedTicket: Pick<Ticket, 'status'> | null) {
  const ticketRepository = {
    findVisibleToUser: vi.fn().mockResolvedValue(savedTicket),
    changeStatusAndLogActivity: vi.fn().mockResolvedValue({ status: 'IN_PROGRESS' }),
  };
  const useCase = new ChangeTicketStatusUseCase(ticketRepository as unknown as TicketRepository);
  return { ticketRepository, useCase };
}

const startProgress = {
  ticketId: 'ticket',
  requestedStatus: 'IN_PROGRESS',
  expectedCurrentStatus: 'OPEN',
  currentUser: agent,
} as const;

describe('changing the status of a ticket', () => {
  it('saves an allowed change', async () => {
    const { ticketRepository, useCase } = setUp({ status: 'OPEN' });

    await useCase.execute(startProgress);

    expect(ticketRepository.changeStatusAndLogActivity).toHaveBeenCalledWith({
      ticketId: 'ticket',
      previousStatus: 'OPEN',
      newStatus: 'IN_PROGRESS',
      changedBy: agent,
    });
  });

  it('saves nothing when the ticket already has the status, even with a stale expectation', async () => {
    const { ticketRepository, useCase } = setUp({ status: 'IN_PROGRESS' });

    await expect(useCase.execute(startProgress)).resolves.toEqual({ status: 'IN_PROGRESS' });
    expect(ticketRepository.changeStatusAndLogActivity).not.toHaveBeenCalled();
  });

  it.each([
    ['the ticket is not visible', null, TicketNotFoundError],
    ['somebody changed it meanwhile', { status: 'CLOSED' } as const, TicketChangedMeanwhileError],
  ])('saves nothing when %s', async (_reason, savedTicket, expectedError) => {
    const { ticketRepository, useCase } = setUp(savedTicket);

    await expect(useCase.execute(startProgress)).rejects.toThrow(expectedError);
    expect(ticketRepository.changeStatusAndLogActivity).not.toHaveBeenCalled();
  });

  it('saves nothing when the transition is not allowed', async () => {
    const { ticketRepository, useCase } = setUp({ status: 'OPEN' });

    await expect(useCase.execute({ ...startProgress, requestedStatus: 'CLOSED' })).rejects.toThrow(
      StatusTransitionNotAllowedError,
    );
    expect(ticketRepository.changeStatusAndLogActivity).not.toHaveBeenCalled();
  });
});
