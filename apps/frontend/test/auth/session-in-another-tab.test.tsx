import { act, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../support/render-app';
import {
  admin,
  agent,
  apiError,
  buildComment,
  buildTicket,
  fakeSupportDeskApi,
} from '../support/support-desk-api';

const ticket = buildTicket();

/** What the browser reports when the user comes back to this tab. */
const returnToTheTab = () =>
  act(() => {
    window.dispatchEvent(new Event('visibilitychange'));
  });

function renderTicketPageWhoseSessionMayChange() {
  let sessionUser: typeof admin | null = admin;
  let isAnotherSession = false;
  const calls = fakeSupportDeskApi({
    override: (call) => {
      if (call.path === '/auth/me') {
        return sessionUser
          ? { status: 200, body: sessionUser }
          : apiError(401, 'NOT_AUTHENTICATED');
      }
      // Never answered, so anything still on screen belongs to the previous user.
      if (isAnotherSession && call.path.endsWith('/comments')) return new Promise(() => {});
      return undefined;
    },
    comments: [buildComment()],
  });
  const app = renderApp(`/tickets/${ticket.id}`);
  const replaceSessionWith = (user: typeof admin | null) => {
    sessionUser = user;
    isAnotherSession = true;
  };

  return { ...app, calls, replaceSessionWith };
}

describe('a session changed in another tab', () => {
  it('shows the new user and drops what the previous one loaded', async () => {
    const { replaceSessionWith } = renderTicketPageWhoseSessionMayChange();
    await screen.findByText('We are looking into it.');

    replaceSessionWith(agent);
    returnToTheTab();

    expect(
      await screen.findByRole('button', { name: new RegExp(`Account menu.*${agent.name}`) }),
    ).toBeDefined();
    await waitFor(() => expect(screen.queryByText('We are looking into it.')).toBeNull());
    expect(await screen.findByRole('status', { name: 'Loading comments' })).toBeDefined();
  });

  it('goes to sign-in after a sign-out in the other tab', async () => {
    const { replaceSessionWith } = renderTicketPageWhoseSessionMayChange();
    await screen.findByText('We are looking into it.');

    replaceSessionWith(null);
    returnToTheTab();

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeDefined();
  });

  it('keeps everything when it is still the same user', async () => {
    const { calls } = renderTicketPageWhoseSessionMayChange();
    await screen.findByText('We are looking into it.');

    returnToTheTab();

    await waitFor(() => expect(calls.filter((call) => call.path === '/auth/me')).toHaveLength(2));
    expect(screen.getByText('We are looking into it.')).toBeDefined();
  });
});
