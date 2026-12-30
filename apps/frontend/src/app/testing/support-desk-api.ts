import type {
  ActivityEntryResponse,
  CommentResponse,
  CurrentUserResponse,
  TicketResponse,
} from '@support-desk/shared';
import { installFakeApi, type FakeApiCall, type FakeApiReply } from '@/services/fake-api';

export const admin: CurrentUserResponse = {
  id: '10000000-0000-4000-8000-000000000001',
  name: 'Iryna Shevchenko',
  email: 'admin@support-desk.example',
  role: 'ADMIN',
  createdAt: '2026-12-01T08:00:00.000Z',
};

export const agent: CurrentUserResponse = {
  id: '10000000-0000-4000-8000-000000000002',
  name: 'Maksym Bondar',
  email: 'maksym@support-desk.example',
  role: 'SUPPORT_AGENT',
  createdAt: '2026-12-01T08:00:00.000Z',
};

export function buildTicket(overrides: Partial<TicketResponse> = {}): TicketResponse {
  return {
    id: '20000000-0000-4000-8000-000000000001',
    number: 1024,
    title: 'Cannot export invoices',
    description: 'The export button does nothing.',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    customerName: 'Olena Koval',
    customerEmail: 'olena@example.com',
    assignee: { id: agent.id, name: agent.name },
    createdAt: '2026-12-29T08:00:00.000Z',
    updatedAt: '2026-12-30T09:15:00.000Z',
    allowedNextStatuses: ['RESOLVED'],
    permissions: { canEdit: true, canAssign: false, canDelete: false, canComment: true },
    ...overrides,
  };
}

export function buildComment(overrides: Partial<CommentResponse> = {}): CommentResponse {
  return {
    id: '30000000-0000-4000-8000-000000000001',
    body: 'We are looking into it.',
    author: { id: agent.id, name: agent.name },
    createdAt: '2026-12-29T10:00:00.000Z',
    ...overrides,
  };
}

export function buildActivityEntry(
  overrides: Partial<ActivityEntryResponse> = {},
): ActivityEntryResponse {
  return {
    id: '40000000-0000-4000-8000-000000000001',
    type: 'TICKET_CREATED',
    previousValue: null,
    newValue: null,
    actor: { id: admin.id, name: admin.name },
    createdAt: '2026-12-29T08:00:00.000Z',
    ...overrides,
  };
}

export function ticketPage(
  items: TicketResponse[],
  { page = 1, totalItems = items.length, totalPages = Math.ceil(totalItems / 20) } = {},
): FakeApiReply {
  return { status: 200, body: { items, page, pageSize: 20, totalItems, totalPages } };
}

export function apiError(status: number, code: string, details: unknown = null): FakeApiReply {
  return { status, body: { code, message: 'Raw server text', details } };
}

interface SupportDeskApiOptions {
  /** Who already has a session when the app opens. */
  signedInUser?: CurrentUserResponse | null;
  tickets?: (call: FakeApiCall) => FakeApiReply | Promise<FakeApiReply>;
  /** The ticket that every ticket address answers with. */
  ticket?: TicketResponse;
  comments?: CommentResponse[];
  activity?: ActivityEntryResponse[];
  /** Replaces the default reply of any call; return nothing to keep the default. */
  override?: (call: FakeApiCall) => FakeApiReply | Promise<FakeApiReply> | undefined;
}

export function fakeSupportDeskApi({
  signedInUser = admin,
  tickets = () => ticketPage([buildTicket()]),
  ticket = buildTicket(),
  comments = [],
  activity = [],
  override,
}: SupportDeskApiOptions = {}) {
  let sessionUser = signedInUser;

  return installFakeApi((call) => {
    const overridden = override?.(call);
    if (overridden) return overridden;

    switch (`${call.method} ${call.path}`) {
      case 'GET /auth/me':
        return sessionUser
          ? { status: 200, body: sessionUser }
          : apiError(401, 'NOT_AUTHENTICATED');
      case 'POST /auth/login': {
        const { email } = call.body as { email: string };
        sessionUser = email === agent.email ? agent : admin;
        return { status: 200, body: sessionUser };
      }
      case 'POST /auth/logout':
        sessionUser = null;
        return { status: 204 };
      case 'GET /users':
        return { status: 200, body: [agent] };
      case 'GET /tickets':
        return tickets(call);
      case `GET /tickets/${ticket.id}`:
        return { status: 200, body: ticket };
      case `GET /tickets/${ticket.id}/comments`:
        return { status: 200, body: [...comments] };
      case `GET /tickets/${ticket.id}/activity`:
        return { status: 200, body: [...activity] };
      default:
        return apiError(404, 'ROUTE_NOT_FOUND');
    }
  });
}
