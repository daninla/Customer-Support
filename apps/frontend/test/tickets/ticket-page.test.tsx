import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiCall } from '../support/fake-api';
import { renderApp } from '../support/render-app';
import {
  agent,
  apiError,
  buildActivityEntry,
  buildComment,
  buildTicket,
  fakeSupportDeskApi,
} from '../support/support-desk-api';

const ticket = buildTicket();
const address = `/tickets/${ticket.id}`;
const anotherAgentsTicket = buildTicket({
  assignee: { id: '10000000-0000-4000-8000-000000000003', name: 'Sofia Melnyk' },
  allowedNextStatuses: [],
  permissions: { canEdit: false, canAssign: false, canDelete: false, canComment: false },
});
const resolvedTicket = buildTicket({
  status: 'RESOLVED',
  allowedNextStatuses: ['CLOSED', 'IN_PROGRESS'],
  permissions: { canEdit: true, canAssign: false, canDelete: false, canComment: false },
});
const adminsTicket = buildTicket({
  permissions: { canEdit: true, canAssign: true, canDelete: true, canComment: true },
});

const findTitle = () => screen.findByRole('heading', { name: 'Cannot export invoices' });
const sent = (calls: FakeApiCall[], method: string) =>
  calls.filter((call) => call.method === method);
const commentBox = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Comment' });

describe('ticket page', () => {
  it('shows the ticket with its comments and history', async () => {
    fakeSupportDeskApi({
      comments: [buildComment()],
      activity: [
        buildActivityEntry(),
        buildActivityEntry({
          id: '40000000-0000-4000-8000-000000000002',
          type: 'STATUS_CHANGED',
          previousValue: 'OPEN',
          newValue: 'IN_PROGRESS',
        }),
        buildActivityEntry({
          id: '40000000-0000-4000-8000-000000000003',
          type: 'DETAILS_UPDATED',
          newValue: 'title, customerName',
        }),
      ],
    });
    renderApp(address);

    expect(await findTitle()).toBeDefined();
    for (const text of ['TKT-1024', 'The export button does nothing.', 'Olena Koval']) {
      expect(screen.getByText(text)).toBeDefined();
    }
    expect(screen.getByRole('link', { name: 'olena@example.com' })).toBeDefined();
    expect(await screen.findByText('We are looking into it.')).toBeDefined();
    const history = within(screen.getByRole('region', { name: 'History' }));
    const entries = (await history.findAllByRole('listitem')).map((entry) => entry.textContent);
    expect(entries[0]).toContain('Iryna Shevchenko created the ticket');
    expect(entries[1]).toContain('changed status from Open to In progress');
    expect(entries[2]).toContain('edited title and customer name');
  });

  it.each([
    ['an unknown ticket', apiError(404, 'TICKET_NOT_FOUND')],
    ['a broken ticket address', apiError(400, 'VALIDATION_FAILED', [])],
  ])('says that there is no ticket for %s', async (_case, reply) => {
    fakeSupportDeskApi({ override: (call) => (call.path === '/tickets/nope' ? reply : undefined) });
    renderApp('/tickets/nope');

    expect(await screen.findByText('Ticket not found')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Back to tickets' })).toBeDefined();
  });

  it('says that loading failed and retries on request', async () => {
    let isBroken = true;
    fakeSupportDeskApi({
      override: (call) =>
        isBroken && call.path === `/tickets/${ticket.id}`
          ? apiError(500, 'INTERNAL_ERROR')
          : undefined,
    });
    const { user } = renderApp(address);

    expect(await screen.findByText('Could not load the ticket')).toBeDefined();
    isBroken = false;
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await findTitle()).toBeDefined();
  });

  it('lets an agent only read a ticket assigned to somebody else', async () => {
    const calls = fakeSupportDeskApi({
      signedInUser: agent,
      ticket: anotherAgentsTicket,
      comments: [buildComment()],
    });
    renderApp(address);
    await findTitle();

    expect(screen.getByText(/you can read it but not change it/)).toBeDefined();
    expect(await screen.findByText('We are looking into it.')).toBeDefined();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Edit ticket' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Delete|Reopen|Add comment/ })).toBeNull();
    expect(calls.some((call) => call.path === '/users')).toBe(false);
  });

  it('offers only the allowed statuses and sends the status the user saw', async () => {
    const calls = fakeSupportDeskApi({
      signedInUser: agent,
      override: (call) =>
        call.path.endsWith('/status')
          ? { status: 200, body: buildTicket({ status: 'RESOLVED', allowedNextStatuses: [] }) }
          : undefined,
    });
    const { user } = renderApp(address);
    await findTitle();

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    const offered = (await screen.findAllByRole('option')).map((option) => option.textContent);
    expect(offered).toEqual(['In progress', 'Resolved']);
    await user.click(screen.getByRole('option', { name: 'Resolved' }));

    await waitFor(() =>
      expect(sent(calls, 'PATCH').at(-1)?.body).toEqual({
        status: 'RESOLVED',
        expectedCurrentStatus: 'IN_PROGRESS',
      }),
    );
  });

  it('shows the fresh ticket when somebody else changed the status first', async () => {
    const currentTicket = buildTicket({ status: 'CLOSED', allowedNextStatuses: ['IN_PROGRESS'] });
    let hasConflicted = false;
    fakeSupportDeskApi({
      override: (call) => {
        if (call.path.endsWith('/status')) {
          hasConflicted = true;
          return apiError(409, 'TICKET_CHANGED_MEANWHILE', { currentTicket });
        }
        // Later reads must not be what puts the new status on screen.
        if (hasConflicted && call.path === `/tickets/${ticket.id}`)
          return 'network-failure' as never;
        return undefined;
      },
    });
    const { user } = renderApp(address);
    await findTitle();

    await user.click(screen.getByRole('combobox', { name: 'Status' }));
    await user.click(await screen.findByRole('option', { name: 'Resolved' }));

    expect(await screen.findByText(/Somebody else changed this ticket/)).toBeDefined();
    expect(screen.getByRole('combobox', { name: 'Status' }).textContent).toContain('Closed');
  });

  it('changes the priority', async () => {
    const calls = fakeSupportDeskApi({
      override: (call) =>
        call.method === 'PATCH'
          ? { status: 200, body: buildTicket({ priority: 'URGENT' }) }
          : undefined,
    });
    const { user } = renderApp(address);
    await findTitle();

    await user.click(screen.getByRole('combobox', { name: 'Priority' }));
    await user.click(await screen.findByRole('option', { name: 'Urgent' }));

    await waitFor(() =>
      expect(sent(calls, 'PATCH')).toMatchObject([
        { path: `/tickets/${ticket.id}`, body: { priority: 'URGENT' } },
      ]),
    );
  });

  it('lets an admin unassign the ticket', async () => {
    const calls = fakeSupportDeskApi({
      ticket: adminsTicket,
      override: (call) =>
        call.method === 'PATCH'
          ? { status: 200, body: { ...adminsTicket, assignee: null } }
          : undefined,
    });
    const { user } = renderApp(address);
    await findTitle();

    await user.click(screen.getByRole('combobox', { name: 'Assignee' }));
    await user.click(await screen.findByRole('option', { name: 'Unassigned' }));

    await waitFor(() =>
      expect(sent(calls, 'PATCH')).toMatchObject([
        { path: `/tickets/${ticket.id}/assignee`, body: { assigneeId: null } },
      ]),
    );
  });

  it('explains why a resolved ticket takes no comments and reopens it', async () => {
    let isReopened = false;
    const calls = fakeSupportDeskApi({
      signedInUser: agent,
      override: (call) => {
        if (call.path === `/tickets/${ticket.id}`) {
          return { status: 200, body: isReopened ? ticket : resolvedTicket };
        }
        if (call.path.endsWith('/status')) {
          isReopened = true;
          return { status: 200, body: ticket };
        }
        return undefined;
      },
    });
    const { user } = renderApp(address);
    await findTitle();
    expect(screen.getByText(/resolved, so it does not accept new comments/)).toBeDefined();
    expect(screen.queryByRole('textbox', { name: 'Comment' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Reopen ticket' }));

    expect(await screen.findByRole('textbox', { name: 'Comment' })).toBeDefined();
    expect(sent(calls, 'PATCH').at(-1)?.body).toEqual({
      status: 'IN_PROGRESS',
      expectedCurrentStatus: 'RESOLVED',
    });
  });

  it('adds a comment and empties the box', async () => {
    const comments = [] as ReturnType<typeof buildComment>[];
    const calls = fakeSupportDeskApi({
      comments,
      override: (call) => {
        if (call.method !== 'POST') return undefined;
        const comment = buildComment({ body: 'Fixed in the last release.' });
        comments.push(comment);
        return { status: 201, body: comment };
      },
    });
    const { user } = renderApp(address);
    await findTitle();

    await user.type(commentBox(), 'Fixed in the last release.');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    await waitFor(() => expect(commentBox().value).toBe(''));
    expect(await screen.findByText('Fixed in the last release.')).toBeDefined();
    expect(sent(calls, 'POST').at(-1)?.body).toEqual({ body: 'Fixed in the last release.' });
  });

  it('does not send an empty comment', async () => {
    const calls = fakeSupportDeskApi();
    const { user } = renderApp(address);
    await findTitle();

    await user.type(commentBox(), '   ');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('Write a comment first.')).toBeDefined();
    expect(sent(calls, 'POST')).toEqual([]);
  });

  it('shows a server validation error next to the comment and keeps the draft', async () => {
    fakeSupportDeskApi({
      override: (call) =>
        call.method === 'POST'
          ? apiError(400, 'VALIDATION_FAILED', [{ field: 'body', message: 'Too long for us.' }])
          : undefined,
    });
    const { user } = renderApp(address);
    await findTitle();

    await user.type(commentBox(), 'My draft');
    await user.click(screen.getByRole('button', { name: 'Add comment' }));

    expect(await screen.findByText('Too long for us.')).toBeDefined();
    expect(commentBox().value).toBe('My draft');
  });

  it('deletes only after a confirmation that names the ticket', async () => {
    const calls = fakeSupportDeskApi({
      ticket: adminsTicket,
      override: (call) => (call.method === 'DELETE' ? { status: 204 } : undefined),
    });
    const { user, router } = renderApp(address);
    await findTitle();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    expect(dialog.getByText(/TKT-1024/)).toBeDefined();
    expect(dialog.getByText(/comments and history/)).toBeDefined();
    await user.click(dialog.getByRole('button', { name: 'Keep ticket' }));
    expect(sent(calls, 'DELETE')).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const readsBeforeDeleting = calls.filter((call) => call.path.includes(ticket.id)).length;
    await user.click(await screen.findByRole('button', { name: 'Delete ticket' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets'));
    expect(await screen.findByText('Ticket TKT-1024 deleted')).toBeDefined();
    // The DELETE itself is the only further request about this ticket.
    expect(calls.filter((call) => call.path.includes(ticket.id))).toHaveLength(
      readsBeforeDeleting + 1,
    );
  });

  it('puts comments and history in tabs on a phone', async () => {
    window.innerWidth = 375;
    fakeSupportDeskApi({ comments: [buildComment()], activity: [buildActivityEntry()] });
    const { user } = renderApp(address);
    await findTitle();
    expect(await screen.findByText('We are looking into it.')).toBeDefined();

    await user.type(commentBox(), 'Half a thought');
    await user.click(screen.getByRole('tab', { name: 'History' }));

    expect(await screen.findByText(/created the ticket/)).toBeDefined();
    expect(screen.queryByRole('textbox', { name: 'Comment' })).toBeNull();
    await user.click(screen.getByRole('tab', { name: 'Comments' }));
    expect(commentBox().value).toBe('Half a thought');
  });
});
