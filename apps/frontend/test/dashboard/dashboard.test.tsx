import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiCall } from '../support/fake-api';
import { chooseAssignee, renderApp } from '../support/render-app';
import {
  agent,
  apiError,
  buildTicket,
  fakeSupportDeskApi,
  ticketPage,
} from '../support/support-desk-api';

const callsTo = (calls: FakeApiCall[], path: string) => calls.filter((call) => call.path === path);

const findCards = () => screen.findByRole('list', { name: 'Ticket numbers' });

async function readCards() {
  return within(await findCards())
    .getAllByRole('link')
    .map((card) => [card.getAttribute('aria-label'), card.getAttribute('href')]);
}

describe('dashboard', () => {
  it('shows an admin every number with a link to the matching list', async () => {
    fakeSupportDeskApi();
    renderApp('/');

    expect(await readCards()).toEqual([
      ['Total: 60', '/tickets'],
      ['Open: 21', '/tickets?status=OPEN'],
      ['In progress: 17', '/tickets?status=IN_PROGRESS'],
      ['Resolved: 12', '/tickets?status=RESOLVED'],
      ['Unassigned: 7', '/tickets?status=OPEN%2CIN_PROGRESS&assigneeId=unassigned'],
    ]);
  });

  it('links an agent’s numbers to their own tickets', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent });
    const { user } = renderApp('/');

    expect(await readCards()).toEqual([
      ['Total: 30', '/tickets'],
      ['Open: 11', '/tickets?status=OPEN'],
      ['In progress: 8', '/tickets?status=IN_PROGRESS'],
      ['Resolved: 6', '/tickets?status=RESOLVED'],
      ['Assigned to me: 19', '/tickets?status=OPEN%2CIN_PROGRESS'],
    ]);
    await user.click(screen.getByRole('link', { name: 'Assigned to me: 19' }));

    await screen.findByRole('link', { name: 'Cannot export invoices' });
    expect(screen.getByRole('tab', { name: 'My tickets' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(callsTo(calls, '/tickets').at(-1)?.queryParameters).toMatchObject({
      assigneeId: agent.id,
      status: 'OPEN,IN_PROGRESS',
    });
  });

  it('puts the charts into words for screen readers', async () => {
    fakeSupportDeskApi();
    renderApp('/');

    expect(
      await screen.findByText('Dec 28 to Dec 30 (UTC): 5 tickets created, 5 resolved.'),
    ).toBeDefined();
    expect(
      await screen.findByText(
        'Tickets by status: Open 21, In progress 17, Resolved 12, Closed 10.',
      ),
    ).toBeDefined();
    expect(
      screen.getByText('Tickets by priority: Low 14, Medium 25, High 15, Urgent 6.'),
    ).toBeDefined();
  });

  it('lists recent activity with a link to each ticket', async () => {
    fakeSupportDeskApi();
    renderApp('/');

    const feed = await screen.findByRole('region', { name: 'Recent activity' });
    const link = await within(feed).findByRole('link', { name: 'TKT-1024 Export fails' });
    expect(link.getAttribute('href')).toBe('/tickets/20000000-0000-4000-8000-000000000001');
    expect(feed.textContent).toContain('changed status from Open to Resolved');
  });

  it('keeps the rest of the page when one section fails, and retries it', async () => {
    let isTrendBroken = true;
    fakeSupportDeskApi({
      override: (call) =>
        isTrendBroken && call.path === '/stats/ticket-trend'
          ? apiError(500, 'INTERNAL_ERROR')
          : undefined,
    });
    const { user } = renderApp('/');

    expect(await screen.findByText('Could not load the trend')).toBeDefined();
    expect(await findCards()).toBeDefined();

    isTrendBroken = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText(/5 tickets created, 5 resolved/)).toBeDefined();
  });

  it('offers to create the first ticket instead of empty charts', async () => {
    fakeSupportDeskApi({
      override: (call) =>
        call.path === '/stats/summary'
          ? {
              status: 200,
              body: {
                role: 'ADMIN',
                totalCount: 0,
                openCount: 0,
                inProgressCount: 0,
                resolvedCount: 0,
                unassignedCount: 0,
              },
            }
          : undefined,
    });
    renderApp('/');

    expect(await screen.findByText('No tickets yet')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Create ticket' })).toBeDefined();
    expect(screen.queryByRole('region', { name: 'Recent activity' })).toBeNull();
  });

  it('counts again after a ticket was created', async () => {
    const createdTicket = buildTicket();
    const calls = fakeSupportDeskApi({
      tickets: () => ticketPage([createdTicket]),
      override: (call) =>
        call.method === 'POST' ? { status: 201, body: createdTicket } : undefined,
    });
    const { user } = renderApp('/');
    await findCards();

    await user.click(screen.getByRole('link', { name: 'Tickets' }));
    await user.click(await screen.findByRole('link', { name: 'Create ticket' }));
    await user.type(await screen.findByRole('textbox', { name: 'Title' }), 'Cannot export');
    await user.type(screen.getByRole('textbox', { name: 'Description' }), 'Nothing happens.');
    await user.type(screen.getByRole('textbox', { name: 'Customer name' }), 'Olena Koval');
    await user.type(screen.getByRole('textbox', { name: 'Customer email' }), 'olena@example.com');
    await chooseAssignee(user);
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));
    await screen.findByRole('heading', { name: 'Cannot export invoices' });
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    await waitFor(() => expect(callsTo(calls, '/stats/summary')).toHaveLength(2));
  });

  async function openTicketFromActivity(user: ReturnType<typeof renderApp>['user']) {
    await user.click(await screen.findByRole('link', { name: 'TKT-1024 Export fails' }));
    await screen.findByRole('heading', { name: 'Cannot export invoices' });
  }

  it('counts again after a ticket changed its status', async () => {
    const calls = fakeSupportDeskApi({
      override: (call) =>
        call.method === 'PATCH'
          ? { status: 200, body: buildTicket({ status: 'RESOLVED', allowedNextStatuses: [] }) }
          : undefined,
    });
    const { user } = renderApp('/');
    await openTicketFromActivity(user);

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(await screen.findByRole('option', { name: 'Resolved' }));
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    await waitFor(() => expect(callsTo(calls, '/stats/summary')).toHaveLength(2));
  });

  it('counts again after a ticket was deleted', async () => {
    const deletableTicket = buildTicket({
      permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
    });
    const calls = fakeSupportDeskApi({
      ticket: deletableTicket,
      override: (call) => (call.method === 'DELETE' ? { status: 204 } : undefined),
    });
    const { user, router } = renderApp('/');
    await openTicketFromActivity(user);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const confirmation = await screen.findByRole('alertdialog');
    await user.click(within(confirmation).getByRole('button', { name: 'Delete ticket' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets'));
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    await waitFor(() => expect(callsTo(calls, '/stats/summary')).toHaveLength(2));
  });
});
