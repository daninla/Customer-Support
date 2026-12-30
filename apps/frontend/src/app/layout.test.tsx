import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from './testing/render-app';
import { fakeSupportDeskApi } from './testing/support-desk-api';

const findTicketLink = () => screen.findByRole('link', { name: 'Cannot export invoices' });

describe('layout', () => {
  it('names the page and offers only screens that exist', async () => {
    fakeSupportDeskApi();
    renderApp('/');
    await findTicketLink();

    expect(screen.getByRole('heading', { level: 1, name: 'Tickets' })).toBeDefined();
    const navigation = screen.getByRole('navigation', { name: 'Main' });
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Tickets']);
  });

  it('switches to the dark theme and remembers it', async () => {
    fakeSupportDeskApi();
    const { user } = renderApp('/tickets');
    await findTicketLink();

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('support-desk-theme')).toContain('dark');
  });

  it('leads from a ticket title to a page that says details are not built yet', async () => {
    fakeSupportDeskApi();
    const { user } = renderApp('/tickets');

    await user.click(await findTicketLink());

    expect(await screen.findByText('This page is not built yet')).toBeDefined();
  });

  it('explains an unknown address', async () => {
    fakeSupportDeskApi();
    renderApp('/nowhere');

    expect(await screen.findByText('Page not found')).toBeDefined();
  });
});
