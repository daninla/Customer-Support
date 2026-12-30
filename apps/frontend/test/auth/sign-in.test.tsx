import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../support/render-app';
import { agent, apiError, fakeSupportDeskApi } from '../support/support-desk-api';

describe('signing in', () => {
  it('sends a signed-out visitor to sign-in and then back to the requested address', async () => {
    fakeSupportDeskApi({ signedInUser: null });
    const { user, router, currentSearchParams } = renderApp('/tickets?priority=HIGH');

    await user.type(await screen.findByLabelText('Email'), 'admin@support-desk.example');
    await user.type(screen.getByLabelText('Password'), 'DemoAdmin123!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('link', { name: 'Cannot export invoices' })).toBeDefined();
    expect(router.state.location.pathname).toBe('/tickets');
    expect(currentSearchParams()).toEqual({ priority: 'HIGH' });
  });

  it('shows the demo passwords and signs in with one click', async () => {
    const calls = fakeSupportDeskApi({ signedInUser: null });
    const { user } = renderApp('/sign-in');

    const demoAccounts = await screen.findByRole('region', { name: 'Demo accounts' });
    expect(within(demoAccounts).getByText('DemoAdmin123!')).toBeDefined();
    expect(within(demoAccounts).getByText('DemoAgent123!')).toBeDefined();
    await user.click(
      within(demoAccounts).getByRole('button', { name: /Sign in as Maksym Bondar/ }),
    );

    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeDefined();
    expect(calls.find((call) => call.path === '/auth/login')?.body).toEqual({
      email: agent.email,
      password: 'DemoAgent123!',
    });
  });

  it('offers no demo accounts when the build hides them', async () => {
    vi.stubEnv('VITE_SHOW_DEMO_ACCOUNTS', 'false');
    fakeSupportDeskApi({ signedInUser: null });
    renderApp('/sign-in');

    await screen.findByRole('button', { name: 'Sign in' });

    expect(screen.queryByRole('region', { name: 'Demo accounts' })).toBeNull();
    expect(screen.queryByText('DemoAdmin123!')).toBeNull();
  });

  it('asks to wait after too many attempts', async () => {
    fakeSupportDeskApi({
      signedInUser: null,
      override: (call) =>
        call.path === '/auth/login' ? apiError(429, 'TOO_MANY_REQUESTS') : undefined,
    });
    const { user } = renderApp('/sign-in');

    await user.type(await screen.findByLabelText('Email'), 'admin@support-desk.example');
    await user.type(screen.getByLabelText('Password'), 'wrong password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Too many attempts. Wait a minute and try again.',
    );
  });

  it('explains wrong credentials without showing server text', async () => {
    fakeSupportDeskApi({
      signedInUser: null,
      override: (call) =>
        call.path === '/auth/login' ? apiError(401, 'INVALID_CREDENTIALS') : undefined,
    });
    const { user } = renderApp('/sign-in');

    await user.type(await screen.findByLabelText('Email'), 'admin@support-desk.example');
    await user.type(screen.getByLabelText('Password'), 'wrong password');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Wrong email or password');
    expect(screen.queryByText('Raw server text')).toBeNull();
  });

  it('asks for the missing fields in plain words', async () => {
    fakeSupportDeskApi({ signedInUser: null });
    const { user } = renderApp('/sign-in');

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Enter a valid email address.')).toBeDefined();
    expect(screen.getByText('Enter your password.')).toBeDefined();
  });

  it('puts a server validation error next to its field', async () => {
    fakeSupportDeskApi({
      signedInUser: null,
      override: (call) =>
        call.path === '/auth/login'
          ? apiError(400, 'VALIDATION_FAILED', [{ field: 'email', message: 'Email is not valid.' }])
          : undefined,
    });
    const { user } = renderApp('/sign-in');

    await user.type(await screen.findByLabelText('Email'), 'admin@support-desk.example');
    await user.type(screen.getByLabelText('Password'), 'DemoAdmin123!');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Email is not valid.')).toBeDefined();
    expect(screen.getByLabelText('Email').getAttribute('aria-invalid')).toBe('true');
  });

  it('offers to retry when the session cannot be checked', async () => {
    let isServerReachable = false;
    fakeSupportDeskApi({
      override: () => (isServerReachable ? undefined : 'network-failure'),
    });
    const { user } = renderApp('/tickets');

    const retryButton = await screen.findByRole('button', { name: 'Try again' });
    isServerReachable = true;
    await user.click(retryButton);

    expect(await screen.findByRole('link', { name: 'Cannot export invoices' })).toBeDefined();
  });

  it('returns to sign-in when the session expires', async () => {
    fakeSupportDeskApi({ tickets: () => apiError(401, 'NOT_AUTHENTICATED') });
    renderApp('/tickets');

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeDefined();
  });

  it('gives the next user neither the data nor the address of the previous one', async () => {
    let isSecondSession = false;
    fakeSupportDeskApi({
      override: (call) =>
        isSecondSession && call.path === '/stats/summary' ? new Promise(() => {}) : undefined,
    });
    const { user, router, currentSearchParams } = renderApp('/tickets?priority=HIGH');
    await screen.findByRole('link', { name: 'Cannot export invoices' });
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));
    await screen.findByRole('link', { name: /Unassigned/ });
    await user.click(screen.getByRole('link', { name: 'Tickets' }));

    await user.click(screen.getByRole('button', { name: /Account menu/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Sign out' }));
    isSecondSession = true;
    await user.click(await screen.findByRole('button', { name: /Sign in as Maksym Bondar/ }));

    expect(await screen.findByRole('status', { name: 'Loading ticket numbers' })).toBeDefined();
    expect(screen.queryByRole('link', { name: /Unassigned/ })).toBeNull();
    expect(router.state.location.pathname).toBe('/');
    expect(currentSearchParams()).toEqual({});
  });
});
