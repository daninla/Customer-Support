import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '@/app/AppProviders';
import { createQueryClient } from '@/app/query-client';
import { appRoutes } from '@/app/routes';

export function renderApp(address: string) {
  const router = createMemoryRouter(appRoutes, { initialEntries: [address] });
  const user = userEvent.setup();

  render(
    <AppProviders queryClient={createQueryClient({ retryDelayInMilliseconds: 0 })}>
      <RouterProvider router={router} />
    </AppProviders>,
  );

  const currentSearchParams = () =>
    Object.fromEntries(new URLSearchParams(router.state.location.search));

  return { router, user, currentSearchParams };
}

/** An Admin has to choose who takes a new ticket before it can be created. */
export async function chooseAssignee(
  user: ReturnType<typeof userEvent.setup>,
  agentName = 'Maksym Bondar',
) {
  await user.click(screen.getByRole('combobox', { name: 'Assignee' }));
  await user.click(await screen.findByRole('option', { name: agentName }));
}
