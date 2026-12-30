import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../support/render-app';
import { apiError, buildTicket, fakeSupportDeskApi, ticketPage } from '../support/support-desk-api';

const findTicketLink = () => screen.findByRole('link', { name: 'Cannot export invoices' });

describe('tickets page states', () => {
  it('shows a placeholder while tickets load', async () => {
    fakeSupportDeskApi({ tickets: () => new Promise(() => {}) });
    renderApp('/tickets');

    expect(await screen.findByRole('status', { name: 'Loading tickets' })).toBeDefined();
  });

  it('shows number, customer, status, priority, assignee and update date of a ticket', async () => {
    fakeSupportDeskApi();
    renderApp('/tickets');

    const row = (await findTicketLink()).closest('tr')!;
    for (const text of [
      'TKT-1024',
      'Olena Koval',
      'In progress',
      'High',
      'Maksym Bondar',
      'Dec 29, 2026',
      'Dec 30, 2026',
    ]) {
      expect(within(row).getByText(text)).toBeDefined();
    }
  });

  it('offers to create a ticket when there are none at all', async () => {
    fakeSupportDeskApi({ tickets: () => ticketPage([]) });
    renderApp('/tickets');

    expect(await screen.findByText('No tickets yet')).toBeDefined();
    // One above the list and one in the empty state itself.
    const createLinks = screen.getAllByRole('link', { name: 'Create ticket' });
    expect(createLinks.map((link) => link.getAttribute('href'))).toEqual([
      '/tickets/new',
      '/tickets/new',
    ]);
  });

  it('offers to clear the filters when nothing matches them', async () => {
    fakeSupportDeskApi({
      tickets: (call) =>
        call.queryParameters.priority ? ticketPage([]) : ticketPage([buildTicket()]),
    });
    const { user, currentSearchParams } = renderApp('/tickets?priority=LOW&sortBy=title');

    expect(await screen.findByText('No tickets match these filters')).toBeDefined();
    const emptyState = screen.getByRole('region', { name: 'Nothing found' });
    await user.click(within(emptyState).getByRole('button', { name: 'Clear filters' }));

    expect(await findTicketLink()).toBeDefined();
    expect(currentSearchParams()).toEqual({ sortBy: 'title' });
  });

  it('says that loading failed and retries on request', async () => {
    let isBroken = true;
    fakeSupportDeskApi({
      tickets: () => (isBroken ? apiError(500, 'INTERNAL_ERROR') : ticketPage([buildTicket()])),
    });
    const { user } = renderApp('/tickets');

    expect(await screen.findByText('Could not load tickets')).toBeDefined();
    expect(screen.queryByText('Raw server text')).toBeNull();
    isBroken = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await findTicketLink()).toBeDefined();
  });

  it('offers a way back from a page beyond the last one', async () => {
    fakeSupportDeskApi({
      tickets: (call) =>
        call.queryParameters.page === 9
          ? ticketPage([], { page: 9, totalItems: 1 })
          : ticketPage([buildTicket()]),
    });
    const { user, currentSearchParams } = renderApp('/tickets?page=9');

    await user.click(await screen.findByRole('button', { name: 'Go to the first page' }));

    expect(await findTicketLink()).toBeDefined();
    expect(currentSearchParams()).toEqual({});
  });

  it('shows cards instead of a table on a phone', async () => {
    window.innerWidth = 375;
    fakeSupportDeskApi();
    renderApp('/tickets');

    expect((await findTicketLink()).closest('li')).not.toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });
});
