import type { TicketResponse, TicketStatus } from '@support-desk/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FakeApiCall, FakeApiReply } from '../support/fake-api';
import { renderApp } from '../support/render-app';
import {
  agent,
  apiError,
  buildTicket,
  fakeSupportDeskApi,
  ticketPage,
} from '../support/support-desk-api';

const openTicket = buildTicket({ status: 'OPEN', allowedNextStatuses: ['IN_PROGRESS'] });
const ticketOfAnotherAgent = buildTicket({
  id: '20000000-0000-4000-8000-000000000002',
  number: 1025,
  title: 'Password reset fails',
  status: 'OPEN',
  assignee: { id: '10000000-0000-4000-8000-000000000003', name: 'Sofia Melnyk' },
  allowedNextStatuses: [],
  permissions: { canEdit: false, canAssign: false, canDelete: false, canComment: false },
});

const column = (name: string) => screen.getByRole('region', { name });
const cardIn = (columnName: string, title = openTicket.title) =>
  within(column(columnName)).queryByRole('link', { name: title });

const ticketsInColumns =
  (tickets: () => TicketResponse[]) =>
  (call: FakeApiCall): FakeApiReply =>
    ticketPage(tickets().filter((ticket) => ticket.status === call.queryParameters.status));

/** A board with one open ticket whose status change answers only when the test says so. */
function renderBoardWithHeldStatusChange() {
  let serverTicket = openTicket;
  let answer: (reply: FakeApiReply) => void = () => {};
  const calls = fakeSupportDeskApi({
    signedInUser: agent,
    tickets: ticketsInColumns(() => [serverTicket]),
    override: (call) =>
      call.method === 'PATCH'
        ? new Promise<FakeApiReply>((resolve) => (answer = resolve))
        : undefined,
  });
  const app = renderApp('/tickets?view=board');
  const acceptChange = () => {
    serverTicket = { ...openTicket, status: 'IN_PROGRESS', allowedNextStatuses: ['RESOLVED'] };
    answer({ status: 200, body: serverTicket });
  };
  const refuseChange = () => answer(apiError(409, 'STATUS_TRANSITION_NOT_ALLOWED'));

  return { ...app, calls, acceptChange, refuseChange };
}

const statusChanges = (calls: FakeApiCall[]) => calls.filter((call) => call.method === 'PATCH');

const findOpenCard = () => screen.findByRole('link', { name: openTicket.title });

const movedToInProgress = {
  path: `/tickets/${openTicket.id}/status`,
  body: { status: 'IN_PROGRESS', expectedCurrentStatus: 'OPEN' },
};

describe('switching between table and board', () => {
  it('keeps the view in the URL', async () => {
    fakeSupportDeskApi();
    const { user, currentSearchParams } = renderApp('/tickets');
    await screen.findByRole('table');

    await user.click(screen.getByRole('radio', { name: 'Board' }));

    expect(currentSearchParams()).toEqual({ view: 'board' });
    expect(screen.queryByRole('table')).toBeNull();
    for (const name of ['Open', 'In progress', 'Resolved', 'Closed']) {
      expect(column(name)).toBeDefined();
    }

    await user.click(screen.getByRole('radio', { name: 'Table' }));

    expect(currentSearchParams()).toEqual({});
    expect(await screen.findByRole('table')).toBeDefined();
  });

  it('asks for every column separately, 20 at a time, and hides and ignores the status filter', async () => {
    const calls = fakeSupportDeskApi({ tickets: ticketsInColumns(() => [openTicket]) });
    const { user, currentSearchParams } = renderApp('/tickets?view=board&status=CLOSED');
    await findOpenCard();

    const queries = calls.filter((call) => call.path === '/tickets');
    expect(queries.map((call) => call.queryParameters.status).sort()).toEqual([
      'CLOSED',
      'IN_PROGRESS',
      'OPEN',
      'RESOLVED',
    ]);
    for (const query of queries) {
      expect(query.queryParameters).toMatchObject({ page: 1, pageSize: 20 });
      expect(query.queryParameters).not.toHaveProperty('view');
    }
    expect(screen.queryByRole('button', { name: /^Status:/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();

    // The table gets its filter back.
    await user.click(screen.getByRole('radio', { name: 'Table' }));
    expect(currentSearchParams()).toEqual({ status: 'CLOSED' });
  });
});

describe('board columns', () => {
  it('shows the total in the header and loads the next 20 on "Show more"', async () => {
    const secondTicket = buildTicket({ ...ticketOfAnotherAgent, title: 'Second page ticket' });
    const calls = fakeSupportDeskApi({
      tickets: (call) => {
        if (call.queryParameters.status !== 'OPEN') return ticketPage([]);
        const page = Number(call.queryParameters.page);
        return ticketPage([page === 1 ? openTicket : secondTicket], { page, totalItems: 21 });
      },
    });
    const { user } = renderApp('/tickets?view=board');
    await findOpenCard();
    expect(within(column('Open')).getByText('21')).toBeDefined();

    await user.click(within(column('Open')).getByRole('button', { name: 'Show more' }));

    expect(
      await within(column('Open')).findByRole('link', { name: 'Second page ticket' }),
    ).toBeDefined();
    expect(cardIn('Open')).not.toBeNull();
    expect(calls.at(-1)?.queryParameters).toMatchObject({ status: 'OPEN', page: 2 });
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });

  it('says that "Show more" failed and lets the user try again', async () => {
    let isBroken = true;
    fakeSupportDeskApi({
      tickets: (call) => {
        if (call.queryParameters.status !== 'OPEN') return ticketPage([]);
        if (call.queryParameters.page === 1) return ticketPage([openTicket], { totalItems: 21 });
        return isBroken
          ? apiError(500, 'INTERNAL_ERROR')
          : ticketPage([ticketOfAnotherAgent], { page: 2, totalItems: 21 });
      },
    });
    const { user } = renderApp('/tickets?view=board');
    await findOpenCard();

    await user.click(within(column('Open')).getByRole('button', { name: 'Show more' }));

    expect(await within(column('Open')).findByText('Could not load more tickets.')).toBeDefined();
    expect(cardIn('Open')).not.toBeNull();
    isBroken = false;
    await user.click(within(column('Open')).getByRole('button', { name: 'Try again' }));

    expect(
      await within(column('Open')).findByRole('link', { name: ticketOfAnotherAgent.title }),
    ).toBeDefined();
    expect(screen.queryByText('Could not load more tickets.')).toBeNull();
  });

  it('shows loading, failure with retry, and empty for each column on its own', async () => {
    let isBroken = true;
    fakeSupportDeskApi({
      tickets: (call) => {
        if (call.queryParameters.status === 'CLOSED') return new Promise(() => {});
        if (call.queryParameters.status === 'RESOLVED' && isBroken) {
          return apiError(500, 'INTERNAL_ERROR');
        }
        return ticketPage([]);
      },
    });
    const { user } = renderApp('/tickets?view=board');

    expect(await screen.findByRole('status', { name: 'Loading Closed tickets' })).toBeDefined();
    expect(await within(column('Open')).findByText('No tickets')).toBeDefined();
    expect(await within(column('Resolved')).findByText('Could not load tickets')).toBeDefined();

    isBroken = false;
    await user.click(within(column('Resolved')).getByRole('button', { name: 'Try again' }));

    expect(await within(column('Resolved')).findByText('No tickets')).toBeDefined();
  });

  it('says when nothing in a column matches the filters', async () => {
    fakeSupportDeskApi({ tickets: () => ticketPage([]) });
    renderApp('/tickets?view=board&priority=LOW');

    await waitFor(() => expect(screen.getAllByText('Nothing matches')).toHaveLength(4));
  });
});

describe('changing status on the board without dragging', () => {
  it('moves the card at once', async () => {
    const { user, calls, acceptChange } = renderBoardWithHeldStatusChange();
    await findOpenCard();

    await user.click(screen.getByRole('button', { name: 'Change status of TKT-1024' }));
    const offered = screen.getAllByRole('menuitem').map((item) => item.textContent);
    expect(offered).toEqual(['In progress']);
    await user.click(screen.getByRole('menuitem', { name: 'In progress' }));

    await waitFor(() => expect(cardIn('In progress')).not.toBeNull());
    expect(cardIn('Open')).toBeNull();
    expect(within(column('In progress')).getByText('1')).toBeDefined();
    expect(within(column('Open')).getByText('0')).toBeDefined();
    expect(statusChanges(calls)).toMatchObject([movedToInProgress]);
    // The next choice depends on what the server answers.
    expect(screen.queryByRole('button', { name: 'Change status of TKT-1024' })).toBeNull();

    acceptChange();

    expect(await screen.findByRole('button', { name: 'Change status of TKT-1024' })).toBeDefined();
    expect(cardIn('In progress')).not.toBeNull();
    expect(document.activeElement?.textContent).toContain(openTicket.title);
  });

  it('returns the card and explains when the change fails', async () => {
    const { user, refuseChange } = renderBoardWithHeldStatusChange();
    await findOpenCard();

    await user.click(screen.getByRole('button', { name: 'Change status of TKT-1024' }));
    await user.click(screen.getByRole('menuitem', { name: 'In progress' }));
    await waitFor(() => expect(cardIn('In progress')).not.toBeNull());

    refuseChange();

    expect(await screen.findByText('This status change is no longer allowed.')).toBeDefined();
    expect(cardIn('Open')).not.toBeNull();
    expect(cardIn('In progress')).toBeNull();
    expect(within(column('Open')).getByText('1')).toBeDefined();
  });

  it('puts the card where somebody else has meanwhile moved it', async () => {
    let isAlreadyChanged = false;
    const currentTicket = { ...openTicket, status: 'RESOLVED', allowedNextStatuses: ['CLOSED'] };
    fakeSupportDeskApi({
      signedInUser: agent,
      // Reloading never answers, so only what the refusal said can place the card.
      tickets: (call) =>
        isAlreadyChanged ? new Promise(() => {}) : ticketsInColumns(() => [openTicket])(call),
      override: (call) => {
        if (call.method !== 'PATCH') return undefined;
        isAlreadyChanged = true;
        return apiError(409, 'TICKET_CHANGED_MEANWHILE', { currentTicket });
      },
    });
    const { user } = renderApp('/tickets?view=board');
    await findOpenCard();

    await user.click(screen.getByRole('button', { name: 'Change status of TKT-1024' }));
    await user.click(screen.getByRole('menuitem', { name: 'In progress' }));

    await waitFor(() => expect(cardIn('Resolved')).not.toBeNull());
    expect(cardIn('Open')).toBeNull();
    expect(cardIn('In progress')).toBeNull();
    expect(await screen.findByText(/Somebody else changed this ticket/)).toBeDefined();
  });

  it('does not show a moved card under filters that it does not match', async () => {
    const lowTicket = { ...openTicket, priority: 'LOW' as const };
    fakeSupportDeskApi({
      signedInUser: agent,
      tickets: (call) =>
        ticketsInColumns(() => (call.queryParameters.priority ? [] : [lowTicket]))(call),
      override: (call) => (call.method === 'PATCH' ? new Promise(() => {}) : undefined),
    });
    const { user, router } = renderApp('/tickets?view=board&priority=HIGH');
    await waitFor(() => expect(screen.getAllByText('Nothing matches')).toHaveLength(4));
    await act(() => router.navigate('/tickets?view=board'));
    await findOpenCard();
    await user.click(screen.getByRole('button', { name: 'Change status of TKT-1024' }));
    await user.click(screen.getByRole('menuitem', { name: 'In progress' }));
    await waitFor(() => expect(cardIn('In progress')).not.toBeNull());

    await act(() => router.navigate('/tickets?view=board&priority=HIGH'));

    expect(cardIn('In progress')).toBeNull();
  });

  it('offers no way to move another agent’s ticket', async () => {
    fakeSupportDeskApi({
      signedInUser: agent,
      tickets: ticketsInColumns(() => [ticketOfAnotherAgent]),
    });
    renderApp('/tickets?view=board&tab=all');

    expect(await screen.findByRole('link', { name: 'Password reset fails' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Drag TKT-1025' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change status of TKT-1025' })).toBeNull();
  });
});

const COLUMN_WIDTH = 300;
const COLUMN_ORDER: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const horizontalCenterOf = (status: TicketStatus) =>
  COLUMN_ORDER.indexOf(status) * COLUMN_WIDTH + COLUMN_WIDTH / 2;

/** jsdom has no layout, so the four columns are placed side by side by hand. */
function layOutColumns() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const columnElement = this.closest<HTMLElement>('[data-board-column]');
    const isColumn = columnElement === this;
    const columnIndex = columnElement
      ? COLUMN_ORDER.indexOf(columnElement.dataset.boardColumn as TicketStatus)
      : 0;
    return isColumn
      ? new DOMRect(columnIndex * COLUMN_WIDTH, 0, 280, 600)
      : new DOMRect(columnIndex * COLUMN_WIDTH + 10, 50, 260, 80);
  });
}

describe('dragging a card', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function renderDraggableBoard() {
    layOutColumns();
    const board = renderBoardWithHeldStatusChange();
    await findOpenCard();

    const dragWithMouseTo = async (status: TicketStatus) => {
      const card = screen.getByText('TKT-1024');
      await board.user.pointer([
        { keys: '[MouseLeft>]', target: card, coords: { clientX: 40, clientY: 60 } },
        { target: card, coords: { clientX: 80, clientY: 60 } },
        { target: card, coords: { clientX: horizontalCenterOf(status), clientY: 60 } },
        { keys: '[/MouseLeft]' },
      ]);
    };

    const dragWithKeyboard = async (...arrowPresses: string[]) => {
      screen.getByRole('button', { name: 'Drag TKT-1024' }).focus();
      await board.user.keyboard('[Space]');
      for (const arrowKey of [...arrowPresses, 'Space']) {
        // The keyboard sensor starts listening on the next tick.
        await new Promise((resolve) => setTimeout(resolve, 20));
        await board.user.keyboard(`[${arrowKey}]`);
      }
    };

    return { ...board, dragWithMouseTo, dragWithKeyboard };
  }

  it('changes the status when dropped on an allowed column with the mouse', async () => {
    const { calls, dragWithMouseTo } = await renderDraggableBoard();

    await dragWithMouseTo('IN_PROGRESS');

    await waitFor(() => expect(cardIn('In progress')).not.toBeNull());
    expect(statusChanges(calls)).toMatchObject([movedToInProgress]);
  });

  it('refuses a drop on a forbidden column', async () => {
    const { calls, dragWithMouseTo } = await renderDraggableBoard();

    await dragWithMouseTo('RESOLVED');

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(statusChanges(calls)).toEqual([]);
    expect(cardIn('Open')).not.toBeNull();
  });

  it('works from the keyboard and never stops on a forbidden column', async () => {
    const { calls, dragWithKeyboard } = await renderDraggableBoard();

    await dragWithKeyboard('ArrowRight', 'ArrowRight');

    await waitFor(() => expect(cardIn('In progress')).not.toBeNull());
    expect(statusChanges(calls)).toMatchObject([movedToInProgress]);
    expect(screen.getByText(/TKT-1024 was dropped on In progress/)).toBeDefined();
  });

  it('sends nothing when the card is put back', async () => {
    const { calls, dragWithKeyboard } = await renderDraggableBoard();

    await dragWithKeyboard('ArrowRight', 'ArrowLeft');

    expect(statusChanges(calls)).toEqual([]);
    expect(cardIn('Open')).not.toBeNull();
  });
});
