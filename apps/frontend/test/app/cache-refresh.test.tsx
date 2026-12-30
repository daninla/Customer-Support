import type { TicketResponse } from '@support-desk/shared';
import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiReply } from '../support/fake-api';
import { chooseAssignee, renderApp } from '../support/render-app';
import {
  apiError,
  buildActivityEntry,
  buildTicket,
  fakeSupportDeskApi,
  ticketPage,
} from '../support/support-desk-api';

const ticket = buildTicket({ status: 'OPEN', allowedNextStatuses: ['IN_PROGRESS'] });
const secondTicket = buildTicket({
  id: '20000000-0000-4000-8000-000000000002',
  number: 1025,
  title: 'Password reset fails',
  status: 'OPEN',
  allowedNextStatuses: ['IN_PROGRESS'],
});
const startedTicket = buildTicket({ status: 'IN_PROGRESS', allowedNextStatuses: ['RESOLVED'] });
const statusEntry = buildActivityEntry({
  id: '40000000-0000-4000-8000-000000000002',
  type: 'STATUS_CHANGED',
  previousValue: 'OPEN',
  newValue: 'IN_PROGRESS',
});

const history = () => within(screen.getByRole('region', { name: 'History' }));

/** Lists and history are cached for a while, so only an invalidation brings the news. */
describe('what was loaded before a change', () => {
  it('is loaded again for the history and the list after a status change', async () => {
    let currentTicket: TicketResponse = ticket;
    const activity = [buildActivityEntry()];
    fakeSupportDeskApi({
      activity,
      tickets: () => ticketPage([currentTicket]),
      override: (call) => {
        if (call.path.endsWith('/status')) {
          currentTicket = startedTicket;
          activity.push(statusEntry);
          return { status: 200, body: currentTicket };
        }
        return call.path === `/tickets/${ticket.id}`
          ? { status: 200, body: currentTicket }
          : undefined;
      },
    });
    const { user, router } = renderApp('/tickets');
    await user.click(await screen.findByRole('link', { name: ticket.title }));
    await screen.findByText(/created the ticket/);

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(await screen.findByRole('option', { name: 'In progress' }));

    await waitFor(() => expect(history().getAllByRole('listitem')).toHaveLength(2));
    await act(() => router.navigate('/tickets'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(within(table).getByText('In progress')).toBeDefined());
  });

  it('is loaded again for the list after a ticket is created', async () => {
    const tickets: TicketResponse[] = [ticket];
    fakeSupportDeskApi({
      tickets: () => ticketPage([...tickets]),
      override: (call) => {
        if (call.method !== 'POST') return undefined;
        tickets.push(secondTicket);
        return { status: 201, body: secondTicket };
      },
    });
    const { user, router } = renderApp('/tickets');
    await screen.findByRole('link', { name: ticket.title });

    await act(() => router.navigate('/tickets/new'));
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), secondTicket.title);
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'No email arrives.');
    await user.type(screen.getByRole('textbox', { name: 'Customer name' }), 'Olena Koval');
    await user.type(screen.getByRole('textbox', { name: 'Customer email' }), 'olena@example.com');
    await chooseAssignee(user);
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/tickets/${secondTicket.id}`));
    await act(() => router.navigate('/tickets'));

    expect(await screen.findByRole('link', { name: secondTicket.title })).toBeDefined();
  });

  it('is loaded again for the history of a card moved while another move is pending', async () => {
    const serverTickets = [ticket, secondTicket];
    const activity = [buildActivityEntry()];
    const answers: ((reply: FakeApiReply) => void)[] = [];
    fakeSupportDeskApi({
      activity,
      ticket,
      tickets: (call) =>
        ticketPage(serverTickets.filter((each) => each.status === call.queryParameters.status)),
      override: (call) =>
        call.method === 'PATCH'
          ? new Promise<FakeApiReply>((resolve) => answers.push(resolve))
          : undefined,
    });
    const { user, router } = renderApp(`/tickets/${ticket.id}`);
    await screen.findByText(/created the ticket/);
    await act(() => router.navigate('/tickets?view=board'));

    for (const number of ['TKT-1024', 'TKT-1025']) {
      await user.click(await screen.findByRole('button', { name: `Change status of ${number}` }));
      await user.click(await screen.findByRole('menuitem', { name: 'In progress' }));
    }
    await waitFor(() => expect(answers).toHaveLength(2));
    serverTickets[0] = startedTicket;
    activity.push(statusEntry);
    act(() => answers[0]?.({ status: 200, body: startedTicket }));
    act(() =>
      answers[1]?.({
        status: 200,
        body: { ...secondTicket, status: 'IN_PROGRESS', allowedNextStatuses: ['RESOLVED'] },
      }),
    );
    await act(() => router.navigate(`/tickets/${ticket.id}`));

    await waitFor(() => expect(history().getAllByRole('listitem')).toHaveLength(2));
  });

  it('is loaded again for the list after a ticket is deleted', async () => {
    const adminsTicket = buildTicket({
      permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
    });
    const tickets = [adminsTicket, secondTicket];
    fakeSupportDeskApi({
      ticket: adminsTicket,
      tickets: () => ticketPage([...tickets]),
      override: (call) => {
        if (call.method !== 'DELETE') return undefined;
        tickets.shift();
        return { status: 204 };
      },
    });
    const { user } = renderApp('/tickets');
    await user.click(await screen.findByRole('link', { name: adminsTicket.title }));

    await user.click(await screen.findByRole('button', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    await screen.findByRole('link', { name: secondTicket.title });
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: adminsTicket.title })).toBeNull(),
    );
  });

  it('is loaded again for the history and the list after a refused deletion', async () => {
    let currentTicket: TicketResponse = buildTicket({
      status: 'OPEN',
      permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
    });
    const activity = [buildActivityEntry()];
    fakeSupportDeskApi({
      activity,
      tickets: () => ticketPage([currentTicket]),
      override: (call) => {
        if (call.method === 'DELETE') {
          currentTicket = { ...currentTicket, status: 'IN_PROGRESS' };
          activity.push(statusEntry);
          return apiError(500, 'INTERNAL_ERROR');
        }
        return call.path === `/tickets/${ticket.id}`
          ? { status: 200, body: currentTicket }
          : undefined;
      },
    });
    const { user, router } = renderApp('/tickets');
    await user.click(await screen.findByRole('link', { name: ticket.title }));
    await screen.findByText(/created the ticket/);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    await waitFor(() => expect(history().getAllByRole('listitem')).toHaveLength(2));
    await act(() => router.navigate('/tickets'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(within(table).getByText('In progress')).toBeDefined());
  });

  it('is loaded again for the history and the list after a card is moved', async () => {
    let currentTicket: TicketResponse = ticket;
    const activity = [buildActivityEntry()];
    fakeSupportDeskApi({
      activity,
      ticket,
      tickets: (call) => {
        const column = call.queryParameters.status;
        return ticketPage(!column || column === currentTicket.status ? [currentTicket] : []);
      },
      override: (call) => {
        if (call.method !== 'PATCH') return undefined;
        currentTicket = startedTicket;
        activity.push(statusEntry);
        return { status: 200, body: startedTicket };
      },
    });
    const { user, router } = renderApp('/tickets');
    await screen.findByRole('table');
    await act(() => router.navigate(`/tickets/${ticket.id}`));
    await screen.findByText(/created the ticket/);
    await act(() => router.navigate('/tickets?view=board'));

    await user.click(await screen.findByRole('button', { name: 'Change status of TKT-1024' }));
    await user.click(await screen.findByRole('menuitem', { name: 'In progress' }));
    await act(() => router.navigate(`/tickets/${ticket.id}`));

    await waitFor(() => expect(history().getAllByRole('listitem')).toHaveLength(2));
    await act(() => router.navigate('/tickets'));
    const table = await screen.findByRole('table');
    await waitFor(() => expect(within(table).getByText('In progress')).toBeDefined());
  });
});
