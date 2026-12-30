import { act, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { FakeApiCall } from '../support/fake-api';
import { renderApp } from '../support/render-app';
import {
  agent,
  apiError,
  buildTicket,
  fakeSupportDeskApi,
  ticketPage,
} from '../support/support-desk-api';

const lastTicketQuery = (calls: FakeApiCall[]) =>
  calls.filter((call) => call.path === '/tickets').at(-1)?.queryParameters;

const findTicketLink = () => screen.findByRole('link', { name: 'Cannot export invoices' });

const manyTickets = () => ticketPage([buildTicket()], { totalItems: 45 });

const searchBox = () => screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search tickets' });

const waitLongerThanTheSearchDelay = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 450)));

describe('tickets filters, search, sorting and pages', () => {
  it('filters by several statuses, keeps them in the URL and returns to page 1', async () => {
    const calls = fakeSupportDeskApi({ tickets: manyTickets });
    const { user, currentSearchParams } = renderApp('/tickets?page=2');
    await findTicketLink();

    await user.click(screen.getByRole('button', { name: /Status/, expanded: false }));
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'Open' }));
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'In progress' }));

    expect(currentSearchParams()).toEqual({ status: 'OPEN,IN_PROGRESS' });
    await waitFor(() =>
      expect(lastTicketQuery(calls)).toMatchObject({ status: 'OPEN,IN_PROGRESS', page: 1 }),
    );
  });

  it('filters by priority and returns to page 1', async () => {
    const calls = fakeSupportDeskApi({ tickets: manyTickets });
    const { user, currentSearchParams } = renderApp('/tickets?page=2');
    await findTicketLink();

    await user.click(screen.getByRole('combobox', { name: 'Priority' }));
    await user.click(await screen.findByRole('option', { name: 'Urgent' }));

    expect(currentSearchParams()).toEqual({ priority: 'URGENT' });
    await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ priority: 'URGENT' }));
  });

  it('lets an admin filter by assignee', async () => {
    const calls = fakeSupportDeskApi();
    const { user, currentSearchParams } = renderApp('/tickets');
    await findTicketLink();

    await user.click(screen.getByRole('combobox', { name: 'Assignee' }));
    await user.click(await screen.findByRole('option', { name: 'Maksym Bondar' }));

    expect(currentSearchParams()).toEqual({ assigneeId: agent.id });
    await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ assigneeId: agent.id }));
  });

  it('shows no assignee filter to an agent on "My tickets"', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent });
    renderApp('/tickets');
    await findTicketLink();

    expect(screen.queryByRole('combobox', { name: 'Assignee' })).toBeNull();
    expect(calls.some((call) => call.path.startsWith('/users'))).toBe(false);
  });

  it.each(['table', 'board'])(
    'lets an agent filter "All tickets" by assignee in the %s view',
    async (view) => {
      const calls = fakeSupportDeskApi({ signedInUser: agent });
      const { user, currentSearchParams } = renderApp(`/tickets?tab=all&view=${view}`);

      await user.click(await screen.findByRole('combobox', { name: 'Assignee' }));
      await user.click(await screen.findByRole('option', { name: 'Maksym Bondar' }));

      expect(currentSearchParams()).toMatchObject({ tab: 'all', assigneeId: agent.id });
      await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ assigneeId: agent.id }));
      expect(calls.some((call) => call.path === '/users')).toBe(false);

      await user.click(screen.getByRole('button', { name: 'Clear filters' }));
      expect(currentSearchParams()).not.toHaveProperty('assigneeId');
    },
  );

  it('searches after a pause in typing and returns to page 1', async () => {
    const calls = fakeSupportDeskApi({ tickets: manyTickets });
    const { user, currentSearchParams } = renderApp('/tickets?page=2');
    await findTicketLink();

    await user.type(searchBox(), 'invoice ');
    expect(currentSearchParams()).toEqual({ page: '2' });

    await waitFor(() => expect(currentSearchParams()).toEqual({ search: 'invoice ' }));
    expect(searchBox().value).toBe('invoice ');
    await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ search: 'invoice' }));
    expect(calls.filter((call) => call.path === '/tickets')).toHaveLength(2);
  });

  it('keeps a filter that was changed while a search was still waiting', async () => {
    fakeSupportDeskApi();
    const { user, currentSearchParams } = renderApp('/tickets');
    await findTicketLink();

    await user.type(searchBox(), 'export');
    await user.click(screen.getByRole('combobox', { name: 'Priority' }));
    await user.click(await screen.findByRole('option', { name: 'High' }));

    await waitFor(() =>
      expect(currentSearchParams()).toEqual({ priority: 'HIGH', search: 'export' }),
    );
  });

  it.each(['search=old', 'priority=HIGH'])(
    'empties the search box and drops a waiting search on clearing %s',
    async (query) => {
      fakeSupportDeskApi();
      const { user, currentSearchParams } = renderApp(`/tickets?${query}`);
      await findTicketLink();

      await user.type(searchBox(), 'er');
      await user.click(screen.getByRole('button', { name: 'Clear filters' }));
      await waitLongerThanTheSearchDelay();

      expect(searchBox().value).toBe('');
      expect(currentSearchParams()).toEqual({});
    },
  );

  it('follows the URL in the search box when the user goes back', async () => {
    fakeSupportDeskApi();
    const { router } = renderApp('/tickets');
    await findTicketLink();

    await act(() => router.navigate('/tickets?search=export'));
    expect(searchBox().value).toBe('export');
    await act(() => router.navigate(-1));

    expect(searchBox().value).toBe('');
  });

  it('sorts by a column, reverses it on the next click and returns to page 1', async () => {
    const calls = fakeSupportDeskApi({ tickets: manyTickets });
    const { user, currentSearchParams } = renderApp('/tickets?page=2');
    await findTicketLink();

    await user.click(screen.getByRole('button', { name: 'Priority' }));
    expect(currentSearchParams()).toEqual({ sortBy: 'priority' });
    await user.click(await screen.findByRole('button', { name: 'Priority' }));

    expect(currentSearchParams()).toEqual({ sortBy: 'priority', sortDirection: 'asc' });
    await waitFor(() =>
      expect(lastTicketQuery(calls)).toMatchObject({ sortBy: 'priority', sortDirection: 'asc' }),
    );
    expect(screen.getByRole('columnheader', { name: 'Priority' }).getAttribute('aria-sort')).toBe(
      'ascending',
    );
  });

  it.each([
    ['Title', 'title', 'asc'],
    ['Created', 'createdAt', 'asc'],
    ['Updated', 'updatedAt', 'desc'],
  ])('sorts by %s on the first click', async (column, sortBy, sortDirection) => {
    const calls = fakeSupportDeskApi();
    const { user } = renderApp('/tickets');
    await findTicketLink();

    await user.click(screen.getByRole('button', { name: column }));

    await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ sortBy, sortDirection }));
  });

  it('can return to newest first from the sort list', async () => {
    fakeSupportDeskApi();
    const { user, currentSearchParams } = renderApp('/tickets?sortBy=title&sortDirection=asc');
    await findTicketLink();

    await user.click(screen.getByRole('combobox', { name: 'Sort by' }));
    await user.click(await screen.findByRole('option', { name: 'Newest first' }));

    expect(currentSearchParams()).toEqual({});
  });

  it('moves between pages and keeps the old rows while the next page loads', async () => {
    const calls = fakeSupportDeskApi({
      tickets: (call) => (call.queryParameters.page === 2 ? new Promise(() => {}) : manyTickets()),
    });
    const { user, currentSearchParams } = renderApp('/tickets');
    await findTicketLink();
    expect(screen.getByText('Page 1 of 3')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(currentSearchParams()).toEqual({ page: '2' });
    await waitFor(() => expect(lastTicketQuery(calls)).toMatchObject({ page: 2 }));
    expect(await findTicketLink()).toBeDefined();
  });

  it('starts the next page from the top', async () => {
    const scrollToPosition = vi.fn();
    vi.stubGlobal('scrollTo', scrollToPosition);
    fakeSupportDeskApi({ tickets: manyTickets });
    const { user } = renderApp('/tickets');
    await findTicketLink();
    scrollToPosition.mockClear();

    await user.click(screen.getByRole('button', { name: 'Next page' }));

    await waitFor(() => expect(scrollToPosition).toHaveBeenCalledWith(0, 0));
  });

  it('names the chosen assignee even before the list of agents arrives', async () => {
    fakeSupportDeskApi({
      override: (call) =>
        call.path === '/users/agent-names' ? apiError(500, 'INTERNAL_ERROR') : undefined,
    });
    renderApp(`/tickets?assigneeId=${agent.id}`);
    await findTicketLink();

    expect(screen.getByRole('combobox', { name: 'Assignee' }).textContent).toContain(
      'Selected agent',
    );
  });

  it('falls back to defaults for the broken parts of a link and keeps the good ones', async () => {
    const calls = fakeSupportDeskApi();
    renderApp('/tickets?status=OPEN,NOPE&priority=MAXIMAL&sortBy=colour&page=-3&assigneeId=x');
    await findTicketLink();

    expect(lastTicketQuery(calls)).toEqual({
      status: 'OPEN',
      sortBy: 'createdAt',
      sortDirection: 'desc',
      page: 1,
      pageSize: 20,
    });
  });
});
