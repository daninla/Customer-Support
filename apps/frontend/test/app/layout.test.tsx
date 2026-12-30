import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../support/render-app';
import { agent, fakeSupportDeskApi } from '../support/support-desk-api';

const findTicketLink = () => screen.findByRole('link', { name: 'Cannot export invoices' });

describe('layout', () => {
  it('starts on the dashboard and offers an admin every screen', async () => {
    fakeSupportDeskApi();
    renderApp('/');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeDefined();
    const navigation = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Dashboard', 'Tickets', 'Team']);
  });

  it('does not offer an agent the team page', async () => {
    fakeSupportDeskApi({ signedInUser: agent });
    renderApp('/tickets');
    await findTicketLink();

    const navigation = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Dashboard', 'Tickets']);
  });

  it('switches to the dark theme and remembers it', async () => {
    fakeSupportDeskApi();
    const { user } = renderApp('/tickets');
    await findTicketLink();

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('support-desk-theme')).toContain('dark');
  });

  it('leads from a ticket title to the page of that ticket', async () => {
    fakeSupportDeskApi();
    const { user } = renderApp('/tickets');

    await user.click(await findTicketLink());

    expect(await screen.findByRole('heading', { name: 'Cannot export invoices' })).toBeDefined();
  });

  it('explains an unknown address', async () => {
    fakeSupportDeskApi();
    renderApp('/nowhere');

    expect(await screen.findByText('Page not found')).toBeDefined();
  });
});
