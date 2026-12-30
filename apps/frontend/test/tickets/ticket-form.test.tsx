import { act, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiCall } from '../support/fake-api';
import { chooseAssignee, renderApp } from '../support/render-app';
import { agent, apiError, buildTicket, fakeSupportDeskApi } from '../support/support-desk-api';

const ticket = buildTicket();
const editAddress = `/tickets/${ticket.id}/edit`;

const sent = (calls: FakeApiCall[], method: string) =>
  calls.filter((call) => call.method === method);
const field = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
const findForm = () => screen.findByRole('textbox', { name: 'Title' });
const createReply = (call: FakeApiCall) =>
  call.method === 'POST' ? { status: 201, body: ticket } : undefined;

async function fillNewTicket(user: ReturnType<typeof renderApp>['user']) {
  await findForm();
  await user.type(field('Title'), 'Cannot export invoices');
  await user.type(field('Description'), 'The export button does nothing.');
  await user.type(field('Customer name'), 'Olena Koval');
  await user.type(field('Customer email'), 'olena@example.com');
}

describe('create ticket page', () => {
  it('creates a ticket and opens it without warning about unsaved changes', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent, override: createReply });
    const { user, router } = renderApp('/tickets/new');
    await fillNewTicket(user);

    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/tickets/${ticket.id}`));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sent(calls, 'POST')[0]?.body).toEqual({
      title: 'Cannot export invoices',
      description: 'The export button does nothing.',
      priority: 'MEDIUM',
      customerName: 'Olena Koval',
      customerEmail: 'olena@example.com',
    });
  });

  it('lets an admin choose the assignee', async () => {
    const calls = fakeSupportDeskApi({ override: createReply });
    const { user } = renderApp('/tickets/new');
    await fillNewTicket(user);

    await chooseAssignee(user);
    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    await waitFor(() =>
      expect(sent(calls, 'POST')[0]?.body).toMatchObject({ assigneeId: agent.id }),
    );
  });

  it('does not create an admin’s ticket without an assignee', async () => {
    const calls = fakeSupportDeskApi({ override: createReply });
    const { user } = renderApp('/tickets/new');
    await fillNewTicket(user);

    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    expect(await screen.findByText('Choose an assignee.')).toBeDefined();
    const assignee = screen.getByRole('combobox', { name: 'Assignee' });
    expect(assignee.getAttribute('aria-invalid')).toBe('true');
    expect(sent(calls, 'POST')).toHaveLength(0);
    await user.click(assignee);
    await screen.findByRole('option', { name: 'Maksym Bondar' });
    expect(screen.queryByRole('option', { name: 'Unassigned' })).toBeNull();
  });

  it('gives an agent no assignee field', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent });
    renderApp('/tickets/new');
    await findForm();

    expect(screen.queryByRole('combobox', { name: 'Assignee' })).toBeNull();
    expect(calls.some((call) => call.path === '/users')).toBe(false);
  });

  it('says what is missing next to each field and sends nothing', async () => {
    const calls = fakeSupportDeskApi();
    const { user } = renderApp('/tickets/new');
    await findForm();

    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    for (const message of [
      'Enter a title.',
      'Enter a description.',
      'Enter the customer’s name.',
      'Enter a valid email address.',
    ]) {
      expect(await screen.findByText(message)).toBeDefined();
    }
    expect(sent(calls, 'POST')).toEqual([]);
  });

  it('puts server validation errors next to their fields and keeps what was typed', async () => {
    fakeSupportDeskApi({
      override: (call) =>
        call.method === 'POST'
          ? apiError(400, 'VALIDATION_FAILED', [
              { field: 'customerEmail', message: 'This address is blocked.' },
              { field: 'body', message: 'Something about the whole request.' },
            ])
          : undefined,
    });
    const { user } = renderApp('/tickets/new');
    await fillNewTicket(user);
    await chooseAssignee(user);

    await user.click(screen.getByRole('button', { name: 'Create ticket' }));

    const message = await screen.findByText('This address is blocked.');
    expect(message.closest('[role="group"]')?.contains(field('Customer email'))).toBe(true);
    expect(screen.getByText('Something about the whole request.')).toBeDefined();
    expect(field('Title').value).toBe('Cannot export invoices');
  });

  it('warns before leaving with unsaved changes', async () => {
    fakeSupportDeskApi();
    const { user, router } = renderApp('/tickets/new');
    await findForm();
    await user.type(field('Title'), 'Half');

    const unloading = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unloading);
    expect(unloading.defaultPrevented).toBe(true);

    await user.click(screen.getByRole('link', { name: 'Cancel' }));
    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Keep editing' }));
    expect(router.state.location.pathname).toBe('/tickets/new');
    expect(field('Title').value).toBe('Half');

    await user.click(screen.getByRole('link', { name: 'Cancel' }));
    await user.click(await screen.findByRole('button', { name: 'Discard changes' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets'));
  });

  it('leaves an untouched form without asking', async () => {
    fakeSupportDeskApi();
    const { user, router } = renderApp('/tickets/new');
    await findForm();

    await user.click(screen.getByRole('link', { name: 'Cancel' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/tickets'));
  });
});

describe('edit ticket page', () => {
  it('sends only what the user changed, even after the ticket was read again', async () => {
    let savedTicket = ticket;
    const calls = fakeSupportDeskApi({
      override: (call) => {
        if (call.method === 'PATCH') return { status: 200, body: savedTicket };
        if (call.path === `/tickets/${ticket.id}`) return { status: 200, body: savedTicket };
        return undefined;
      },
    });
    const { user, router } = renderApp(editAddress);
    await findForm();
    expect(field('Title').value).toBe('Cannot export invoices');

    await user.clear(field('Title'));
    await user.type(field('Title'), 'Export is broken');
    // Somebody else edits the description meanwhile, and the page hears about it.
    savedTicket = buildTicket({ description: 'Rewritten by a colleague.' });
    await act(async () => {
      window.dispatchEvent(new Event('visibilitychange'));
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/tickets/${ticket.id}`));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sent(calls, 'PATCH')).toMatchObject([{ body: { title: 'Export is broken' } }]);
    expect(Object.keys(sent(calls, 'PATCH')[0]?.body as object)).toEqual(['title']);
  });

  it('shows the fresh ticket when Edit is opened after somebody else changed it', async () => {
    let savedTicket = ticket;
    fakeSupportDeskApi({
      override: (call) =>
        call.path === `/tickets/${ticket.id}` ? { status: 200, body: savedTicket } : undefined,
    });
    const { user } = renderApp(`/tickets/${ticket.id}`);
    const editLink = await screen.findByRole('link', { name: 'Edit ticket' });
    savedTicket = buildTicket({ title: 'Renamed by a colleague' });

    await user.click(editLink);

    await waitFor(() => expect(field('Title').value).toBe('Renamed by a colleague'));
  });

  it('updates untouched fields from a later read and keeps what is being typed', async () => {
    let savedTicket = ticket;
    const calls = fakeSupportDeskApi({
      override: (call) =>
        call.path.startsWith(`/tickets/${ticket.id}`)
          ? { status: 200, body: savedTicket }
          : undefined,
    });
    const { user, router } = renderApp(editAddress);
    await findForm();
    await user.clear(field('Title'));
    await user.type(field('Title'), 'Export is broken');

    savedTicket = buildTicket({
      title: 'Renamed by a colleague',
      description: 'Rewritten by a colleague.',
      priority: 'URGENT',
    });
    act(() => {
      window.dispatchEvent(new Event('visibilitychange'));
    });

    await waitFor(() => expect(field('Description').value).toBe('Rewritten by a colleague.'));
    expect(screen.getByRole('combobox', { name: 'Priority' }).textContent).toBe('Urgent');
    expect(field('Title').value).toBe('Export is broken');

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/tickets/${ticket.id}`));
    expect(sent(calls, 'PATCH').map((call) => call.body)).toEqual([{ title: 'Export is broken' }]);
  });

  it('cannot be saved a second time while the first save is finishing', async () => {
    let isSaved = false;
    fakeSupportDeskApi({
      override: (call) => {
        if (call.method === 'PATCH') {
          isSaved = true;
          return { status: 200, body: buildTicket({ title: 'Export is broken' }) };
        }
        // The reload that follows the save never answers.
        if (isSaved && call.path === `/tickets/${ticket.id}`) return new Promise<never>(() => {});
        return undefined;
      },
    });
    const { user } = renderApp(editAddress);
    await findForm();
    await user.clear(field('Title'));
    await user.type(field('Title'), 'Export is broken');
    const saveButton = screen.getByRole<HTMLButtonElement>('button', { name: 'Save changes' });

    await user.click(saveButton);
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

    expect(saveButton.disabled).toBe(true);
  });

  it('still warns about unsaved changes after a later read', async () => {
    let savedTicket = ticket;
    fakeSupportDeskApi({
      override: (call) =>
        call.path === `/tickets/${ticket.id}` ? { status: 200, body: savedTicket } : undefined,
    });
    const { user } = renderApp(editAddress);
    await findForm();
    await user.clear(field('Title'));
    await user.type(field('Title'), 'Export is broken');
    savedTicket = buildTicket({ description: 'Rewritten by a colleague.' });
    act(() => {
      window.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(field('Description').value).toBe('Rewritten by a colleague.'));

    await user.click(screen.getByRole('link', { name: 'Cancel' }));

    const dialog = within(await screen.findByRole('alertdialog'));
    await user.click(dialog.getByRole('button', { name: 'Keep editing' }));
    expect(field('Title').value).toBe('Export is broken');
  });

  it('goes back without a request when nothing was changed', async () => {
    const calls = fakeSupportDeskApi();
    const { user, router } = renderApp(editAddress);
    await findForm();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(router.state.location.pathname).toBe(`/tickets/${ticket.id}`));
    expect(sent(calls, 'PATCH')).toEqual([]);
  });

  it('shows no form for a ticket the user may not edit', async () => {
    fakeSupportDeskApi({
      signedInUser: agent,
      ticket: buildTicket({
        permissions: { canEdit: false, canAssign: false, canDelete: false, canComment: false },
      }),
    });
    renderApp(editAddress);

    expect(await screen.findByText('You cannot edit this ticket')).toBeDefined();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
