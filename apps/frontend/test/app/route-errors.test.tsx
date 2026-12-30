import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../support/render-app';
import { fakeSupportDeskApi } from '../support/support-desk-api';

// What a browser does when a new release has replaced the file of a page not yet opened.
vi.mock('@/pages/tickets/TicketsPage', () => {
  throw new TypeError('Failed to fetch dynamically imported module');
});

describe('a page whose code cannot be downloaded', () => {
  it('explains it, keeps the navigation and offers to reload', async () => {
    fakeSupportDeskApi();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user } = renderApp('/tickets');

    expect(await screen.findByText('This page could not be shown')).toBeDefined();
    expect(screen.queryByText(/dynamically imported|Unexpected Application Error/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeDefined();
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    await user.click(screen.getByRole('button', { name: 'Reload page' }));

    expect(reload).toHaveBeenCalledOnce();
  });
});
