import { lazy } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { SignInPage } from '@/pages/sign-in/SignInPage';
import { AppLayout } from './layout/AppLayout';
import { RequireSignedInUser } from './RequireSignedInUser';

// The signed-in pages are downloaded when first opened, which keeps the first load small.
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
  { path: '/sign-in', element: <SignInPage /> },
  {
    element: <RequireSignedInUser />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/tickets" replace /> },
          { path: 'tickets', element: <TicketsPage />, handle: { title: 'Tickets' } },
          { path: 'tickets/new', element: <NewTicketPage />, handle: { title: 'New ticket' } },
          { path: 'tickets/:ticketId', element: <TicketPage />, handle: { title: 'Ticket' } },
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
];
