import { Navigate, type RouteObject } from 'react-router';
import { NotBuiltYetPage } from '@/pages/not-found/NotBuiltYetPage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { SignInPage } from '@/pages/sign-in/SignInPage';
import { TicketsPage } from '@/pages/tickets/TicketsPage';
import { AppLayout } from './layout/AppLayout';
import { RequireSignedInUser } from './RequireSignedInUser';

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
          { path: 'tickets/new', element: <NotBuiltYetPage />, handle: { title: 'New ticket' } },
          { path: 'tickets/:ticketId', element: <NotBuiltYetPage />, handle: { title: 'Ticket' } },
          { path: '*', element: <NotFoundPage />, handle: { title: 'Not found' } },
        ],
      },
    ],
  },
];
