import { lazy } from 'react';
import type { RouteObject } from 'react-router';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { RouteErrorPage } from '@/pages/route-error/RouteErrorPage';
import { SignInPage } from '@/pages/sign-in/SignInPage';
import { AppLayout } from './layout/AppLayout';
import { RequireAdmin } from './RequireAdmin';
import { RequireSignedInUser } from './RequireSignedInUser';

// The signed-in pages are downloaded when first opened, which keeps the first load small.
const DashboardPage = lazy(async () => ({
  default: (await import('@/pages/dashboard/DashboardPage')).DashboardPage,
}));
const TeamPage = lazy(async () => ({
  default: (await import('@/pages/team/TeamPage')).TeamPage,
}));
const TicketsPage = lazy(async () => ({
  default: (await import('@/pages/tickets/TicketsPage')).TicketsPage,
}));
const TicketPage = lazy(async () => ({
  default: (await import('@/pages/ticket/TicketPage')).TicketPage,
}));
const NewTicketPage = lazy(async () => ({
  default: (await import('@/pages/ticket/NewTicketPage')).NewTicketPage,
}));
const EditTicketPage = lazy(async () => ({
  default: (await import('@/pages/ticket/EditTicketPage')).EditTicketPage,
}));

export const appRoutes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/sign-in', element: <SignInPage /> },
      {
        element: <RequireSignedInUser />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                // Inside the layout, so that the navigation survives a page that fails.
                errorElement: <RouteErrorPage />,
                children: [
                  { index: true, element: <DashboardPage />, handle: { title: 'Dashboard' } },
                  {
                    element: <RequireAdmin />,
                    children: [{ path: 'team', element: <TeamPage />, handle: { title: 'Team' } }],
                  },
                  { path: 'tickets', element: <TicketsPage />, handle: { title: 'Tickets' } },
                  {
                    path: 'tickets/new',
                    element: <NewTicketPage />,
                    handle: { title: 'New ticket' },
                  },
                  {
                    path: 'tickets/:ticketId',
                    element: <TicketPage />,
                    handle: { title: 'Ticket' },
                  },
                  {
                    path: 'tickets/:ticketId/edit',
                    element: <EditTicketPage />,
                    handle: { title: 'Edit ticket' },
                  },
                  { path: '*', element: <NotFoundPage />, handle: { title: 'Not found' } },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];
