import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiReply } from '../support/fake-api';
import { renderApp } from '../support/render-app';
import {
  agent,
  apiError,
  buildComment,
  buildTicket,
  fakeSupportDeskApi,
} from '../support/support-desk-api';

const ticket = buildTicket();
const address = `/tickets/${ticket.id}`;
const resolvedTicket = buildTicket({
  status: 'RESOLVED',
  allowedNextStatuses: ['CLOSED', 'IN_PROGRESS'],
  permissions: { canEdit: true, canAssign: false, canDelete: false, canComment: false },
});

const findTitle = () => screen.findByRole('heading', { name: 'Cannot export invoices' });
const commentBox = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Comment' });

function resizeWindow(widthInPixels: number) {
  act(() => {
    window.innerWidth = widthInPixels;
    window.dispatchEvent(new Event('resize'));
  });
}

function isClosingTheTabStopped() {
  const closing = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(closing);
  return closing.defaultPrevented;
}

async function openTicketAndType(draft: string) {
  const app = renderApp(address);
  await findTitle();
  await app.user.type(commentBox(), draft);
  return app;
}

describe('an unsent comment', () => {
  it('survives switching between the desktop and the phone layout', async () => {
    fakeSupportDeskApi();
    await openTicketAndType('Half a thought');

    resizeWindow(375);
    expect(screen.getByRole('tab', { name: 'History' })).toBeDefined();
    expect(commentBox().value).toBe('Half a thought');

    resizeWindow(1280);
    expect(screen.queryByRole('tab')).toBeNull();
    expect(commentBox().value).toBe('Half a thought');
  });

  it('is emptied when it was sent although the layout changed meanwhile', async () => {
    let answer: (reply: FakeApiReply) => void = () => {};
    fakeSupportDeskApi({
      override: (call) =>
        call.method === 'POST'
          ? new Promise<FakeApiReply>((resolve) => (answer = resolve))
          : undefined,
    });
    const { user } = await openTicketAndType('Sent while resizing');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    resizeWindow(375);
    act(() => answer({ status: 201, body: buildComment() }));

    await waitFor(() => expect(commentBox().value).toBe(''));
  });

  it('is emptied as soon as it is saved, and keeps the next one while the page reloads', async () => {
    let isSaved = false;
    const reload = new Promise<FakeApiReply>(() => {});
    fakeSupportDeskApi({
      override: (call) => {
        if (call.method === 'POST') {
          isSaved = true;
          return { status: 201, body: buildComment() };
        }
        // Everything read again after saving is still on its way.
        return isSaved ? reload : undefined;
      },
    });
    const { user } = await openTicketAndType('First comment');

    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    await waitFor(() => expect(commentBox().value).toBe(''));
    await user.type(commentBox(), 'Second comment');
    expect(commentBox().value).toBe('Second comment');
    expect(screen.getByRole('button', { name: 'Add comment' }).hasAttribute('disabled')).toBe(
      false,
    );
  });

  it('cannot be changed or sent again while it is being saved', async () => {
    let answer: (reply: FakeApiReply) => void = () => {};
    const calls = fakeSupportDeskApi({
      override: (call) =>
        call.method === 'POST'
          ? new Promise<FakeApiReply>((resolve) => (answer = resolve))
          : undefined,
    });
    const { user } = await openTicketAndType('Only once');

    await user.click(screen.getByRole('button', { name: 'Add comment' }));
    await user.click(screen.getByRole('button', { name: 'Add comment' }));
    await user.type(commentBox(), ' and more');

    expect(commentBox().value).toBe('Only once');
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
    act(() => answer({ status: 201, body: buildComment() }));
    await waitFor(() => expect(commentBox().value).toBe(''));
  });

  it('is asked about before leaving the page', async () => {
    fakeSupportDeskApi();
    const { user, router } = await openTicketAndType('Half a thought');

    await user.click(screen.getByRole('link', { name: 'Dashboard' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Keep editing' }));

    expect(router.state.location.pathname).toBe(address);
    expect(commentBox().value).toBe('Half a thought');
    expect(isClosingTheTabStopped()).toBe(true);
  });

  it('is not asked about when the box holds only spaces', async () => {
    fakeSupportDeskApi();
    const { user, router } = await openTicketAndType('   ');

    expect(isClosingTheTabStopped()).toBe(false);
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });

  it('does not stop an admin from deleting the ticket', async () => {
    fakeSupportDeskApi({
      ticket: buildTicket({
        permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
      }),
      override: (call) => (call.method === 'DELETE' ? { status: 204 } : undefined),
    });
    const { user, router } = await openTicketAndType('Never mind');

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await user.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets'));
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('does not stop the user from signing out', async () => {
    fakeSupportDeskApi();
    const { user } = await openTicketAndType('Never mind');

    await user.click(screen.getByRole('button', { name: /Account menu/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeDefined();
  });

  it('comes back without the old refusal after a resolved ticket is reopened', async () => {
    let currentTicket = ticket;
    fakeSupportDeskApi({
      signedInUser: agent,
      override: (call) => {
        if (call.method === 'POST') {
          currentTicket = resolvedTicket;
          return apiError(409, 'TICKET_RESOLVED');
        }
        if (call.path.endsWith('/status')) {
          currentTicket = ticket;
          return { status: 200, body: ticket };
        }
        return call.path === `/tickets/${ticket.id}`
          ? { status: 200, body: currentTicket }
          : undefined;
      },
    });
    const { user } = await openTicketAndType('My draft');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    await user.click(await screen.findByRole('button', { name: 'Reopen ticket' }));

    await waitFor(() => expect(commentBox().value).toBe('My draft'));
    expect(screen.queryByText(/This ticket is resolved/)).toBeNull();
  });
});
