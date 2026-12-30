import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../support/render-app';
import { apiError, buildTicket, fakeSupportDeskApi } from '../support/support-desk-api';

const adminsTicket = buildTicket({
  permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
});

describe.each([
  ['the ticket page', `/tickets/${adminsTicket.id}`],
  ['the new ticket form', '/tickets/new'],
  ['the ticket filters', '/tickets'],
])('a list of agents that cannot be loaded on %s', (_place, address) => {
  it('says so and loads again on request', async () => {
    let isBroken = true;
    const calls = fakeSupportDeskApi({
      ticket: adminsTicket,
      override: (call) =>
        isBroken && call.path.startsWith('/users') ? apiError(500, 'INTERNAL_ERROR') : undefined,
    });
    const { user } = renderApp(address);

    expect(await screen.findByText('Could not load the agents')).toBeDefined();
    isBroken = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(screen.queryByText('Could not load the agents')).toBeNull());
    await user.click(screen.getByRole('combobox', { name: /Assignee/ }));
    expect(await screen.findByRole('option', { name: 'Maksym Bondar' })).toBeDefined();
    // Retrying inside a form must not also send the form.
    expect(calls.filter((call) => call.method !== 'GET')).toEqual([]);
    expect(screen.queryByText('Enter a title.')).toBeNull();
  });
});
