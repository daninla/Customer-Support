import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiCall } from '../support/fake-api';
import { renderApp } from '../support/render-app';
import { agent, buildTicket, fakeSupportDeskApi, ticketPage } from '../support/support-desk-api';

const lastTicketQuery = (calls: FakeApiCall[]) =>
  calls.filter((call) => call.path === '/tickets').at(-1)?.queryParameters;

const findTicketLink = () => screen.findByRole('link', { name: 'Cannot export invoices' });

const manyTickets = () => ticketPage([buildTicket()], { totalItems: 45 });

const isSelected = (tabName: string) =>
  screen.getByRole('tab', { name: tabName }).getAttribute('aria-selected');

describe('tickets page tabs', () => {
  it('shows an agent their own tickets first', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent });
    const { currentSearchParams } = renderApp('/tickets');
    await findTicketLink();

    expect(isSelected('My tickets')).toBe('true');
    expect(lastTicketQuery(calls)).toMatchObject({ assigneeId: agent.id });
    expect(currentSearchParams()).toEqual({});
  });

  it('lists every ticket on "All tickets", keeps the tab in the URL and returns to page 1', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent, tickets: manyTickets });
    const { user, currentSearchParams } = renderApp('/tickets?page=2&priority=HIGH');
    await findTicketLink();

    await user.click(screen.getByRole('tab', { name: 'All tickets' }));

    expect(currentSearchParams()).toEqual({ tab: 'all', priority: 'HIGH' });
    await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ page: 1 }));
    expect(lastTicketQuery(calls)).not.toHaveProperty('assigneeId');
    expect(lastTicketQuery(calls)).not.toHaveProperty('tab');
  });

  it('opens "All tickets" from a link and keeps it through filtering, paging and clearing', async () => {
    fakeSupportDeskApi({ signedInUser: agent, tickets: manyTickets });
    const { user, currentSearchParams } = renderApp('/tickets?tab=all');
    await findTicketLink();
    expect(isSelected('All tickets')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(currentSearchParams()).toEqual({ tab: 'all', page: '2' });

    await user.click(screen.getByRole('combobox', { name: 'Priority' }));
    await user.click(await screen.findByRole('option', { name: 'High' }));
    expect(currentSearchParams()).toEqual({ tab: 'all', priority: 'HIGH' });

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(currentSearchParams()).toEqual({ tab: 'all' });
  });

  it('does not let an assignee in the URL change what an agent’s tabs show', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent });
    renderApp('/tickets?assigneeId=unassigned');
    await findTicketLink();

    expect(lastTicketQuery(calls)).toMatchObject({ assigneeId: agent.id });
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull();
  });

  it('says when nothing is assigned to the agent', async () => {
    fakeSupportDeskApi({ signedInUser: agent, tickets: () => ticketPage([]) });
    renderApp('/tickets');

    expect(await screen.findByText('No tickets assigned to you')).toBeDefined();
  });

  it('has no tabs for an admin', async () => {
    const calls = fakeSupportDeskApi();
    renderApp('/tickets?tab=all');
    await findTicketLink();

    expect(screen.queryByRole('tab')).toBeNull();
    expect(lastTicketQuery(calls)).not.toHaveProperty('assigneeId');
  });

  it('offers to create a ticket above a list that has tickets', async () => {
    fakeSupportDeskApi();
    renderApp('/tickets');
    await findTicketLink();

    expect(screen.getByRole('link', { name: 'Create ticket' }).getAttribute('href')).toBe(
      '/tickets/new',
    );
  });
});
