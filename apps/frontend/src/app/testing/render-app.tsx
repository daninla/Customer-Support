import { render } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '../AppProviders';
import { createQueryClient } from '../query-client';
import { appRoutes } from '../routes';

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
