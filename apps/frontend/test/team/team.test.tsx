import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { FakeApiCall } from '../support/fake-api';
import { renderApp } from '../support/render-app';
import { agent, apiError, fakeSupportDeskApi } from '../support/support-desk-api';

const sent = (calls: FakeApiCall[], method: string, path: string) =>
  calls.filter((call) => call.method === method && call.path === path);

const createdUser = {
  id: '10000000-0000-4000-8000-000000000009',
  name: 'Petro Ivanenko',
  email: 'petro@support-desk.example',
  role: 'SUPPORT_AGENT',
  createdAt: '2026-12-30T08:00:00.000Z',
};

const createReply = (call: FakeApiCall) =>
  call.method === 'POST' && call.path === '/users' ? { status: 201, body: createdUser } : undefined;

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

async function fillNewUser(user: ReturnType<typeof renderApp>['user']) {
  await user.type(await screen.findByLabelText('Name'), 'Petro Ivanenko');
  await user.type(field('Email'), 'petro@support-desk.example');
  await user.type(field('Password'), 'LongEnough1!');
}

describe('team page', () => {
  it('shows how many active tickets each agent has', async () => {
    fakeSupportDeskApi();
    renderApp('/team');

    const table = await screen.findByRole('table', { name: 'Agent workload' });
    const row = within(table).getByRole('row', { name: /Maksym Bondar/ });
    expect(row.textContent).toContain('maksym@support-desk.example');
    expect(row.textContent).toContain('19');
  });

  it('sends an agent to the dashboard without asking for admin data', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: agent });
    const { router } = renderApp('/team');

    await screen.findByRole('list', { name: 'Ticket numbers' });
    expect(router.state.location.pathname).toBe('/');
    expect(calls.some((call) => call.path === '/stats/agent-workload')).toBe(false);
    expect(calls.some((call) => call.path === '/users')).toBe(false);
  });

  it('creates a user, says so, empties the form and reloads the workload', async () => {
    const calls = fakeSupportDeskApi({ override: createReply });
    const { user } = renderApp('/team');
    await fillNewUser(user);

    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByText('Created Petro Ivanenko (Support agent).')).toBeDefined();
    expect(sent(calls, 'POST', '/users')[0]?.body).toEqual({
      name: 'Petro Ivanenko',
      email: 'petro@support-desk.example',
      role: 'SUPPORT_AGENT',
      password: 'LongEnough1!',
    });
    expect(field('Name').value).toBe('');
    expect(field('Password').value).toBe('');
    await waitFor(() => expect(sent(calls, 'GET', '/stats/agent-workload')).toHaveLength(2));
  });

  it('creates an admin when that role is chosen', async () => {
    const calls = fakeSupportDeskApi({ override: createReply });
    const { user } = renderApp('/team');
    await fillNewUser(user);

    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(await screen.findByRole('option', { name: 'Admin' }));
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    await waitFor(() =>
      expect(sent(calls, 'POST', '/users')[0]?.body).toMatchObject({ role: 'ADMIN' }),
    );
  });

  it('says what is wrong next to each field and sends nothing', async () => {
    const calls = fakeSupportDeskApi();
    const { user } = renderApp('/team');

    await user.click(await screen.findByRole('button', { name: 'Create user' }));

    for (const message of [
      'Enter a name.',
      'Enter a valid email address.',
      'Use at least 8 characters.',
    ]) {
      expect(await screen.findByText(message)).toBeDefined();
    }
    expect(sent(calls, 'POST', '/users')).toEqual([]);
  });

  it('puts "email already used" next to the email and keeps what was typed', async () => {
    fakeSupportDeskApi({
      override: (call) =>
        call.method === 'POST' ? apiError(409, 'EMAIL_ALREADY_USED') : undefined,
    });
    const { user } = renderApp('/team');
    await fillNewUser(user);

    await user.click(screen.getByRole('button', { name: 'Create user' }));

    expect(await screen.findByText('A user with this email already exists.')).toBeDefined();
    expect(field('Email').getAttribute('aria-invalid')).toBe('true');
    expect(field('Name').value).toBe('Petro Ivanenko');
  });

  it('warns before leaving with a half-filled form', async () => {
    fakeSupportDeskApi();
    const { user, router } = renderApp('/team');
    await user.type(await screen.findByLabelText('Name'), 'Petro');

    await user.click(screen.getByRole('link', { name: 'Tickets' }));

    expect(await screen.findByRole('alertdialog')).toBeDefined();
    expect(router.state.location.pathname).toBe('/team');
  });
});
