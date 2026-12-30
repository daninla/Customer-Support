import type {
  ActivityEntryResponse,
  AgentWorkloadListResponse,
  CommentResponse,
  CurrentUserResponse,
  RecentActivityEntryResponse,
  StatsSummaryResponse,
  TicketDistributionResponse,
  TicketListItemResponse,
  TicketTrendResponse,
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

export const adminSummary: StatsSummaryResponse = {
  role: 'ADMIN',
  totalCount: 60,
  openCount: 21,
  inProgressCount: 17,
  resolvedCount: 12,
  unassignedCount: 7,
};

export const agentSummary: StatsSummaryResponse = {
  role: 'SUPPORT_AGENT',
  totalCount: 30,
  openCount: 11,
  inProgressCount: 8,
  resolvedCount: 6,
  assignedToMeCount: 19,
};

export const trend: TicketTrendResponse = [
  { date: '2026-12-28', createdCount: 3, resolvedCount: 1 },
  { date: '2026-12-29', createdCount: 0, resolvedCount: 0 },
  { date: '2026-12-30', createdCount: 2, resolvedCount: 4 },
];

export const distribution: TicketDistributionResponse = {
  byStatus: { OPEN: 21, IN_PROGRESS: 17, RESOLVED: 12, CLOSED: 10 },
  byPriority: { LOW: 14, MEDIUM: 25, HIGH: 15, URGENT: 6 },
};

export const recentActivity: RecentActivityEntryResponse[] = [
  {
    ...buildActivityEntry({ type: 'STATUS_CHANGED', previousValue: 'OPEN', newValue: 'RESOLVED' }),
    ticket: { id: '20000000-0000-4000-8000-000000000001', number: 1024, title: 'Export fails' },
  },
];

export const workload: AgentWorkloadListResponse = [
  { agent: { id: agent.id, name: agent.name, email: agent.email }, activeTicketCount: 19 },
];

/** The list leaves descriptions out, as the API does. */
function asListItem(ticket: TicketResponse): TicketListItemResponse {
  const listItem: Partial<TicketResponse> = { ...ticket };
  delete listItem.description;
  return listItem as TicketListItemResponse;
}

export function ticketPage(
  items: TicketResponse[],
  { page = 1, totalItems = items.length, totalPages = Math.ceil(totalItems / 20) } = {},
): FakeApiReply {
  return {
    status: 200,
    body: { items: items.map(asListItem), page, pageSize: 20, totalItems, totalPages },
  };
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
      case 'GET /stats/summary':
        return { status: 200, body: sessionUser?.role === 'ADMIN' ? adminSummary : agentSummary };
      case 'GET /stats/ticket-trend':
        return { status: 200, body: trend };
      case 'GET /stats/distribution':
        return { status: 200, body: distribution };
      case 'GET /stats/recent-activity':
        return { status: 200, body: recentActivity };
      case 'GET /stats/agent-workload':
        return { status: 200, body: workload };
      case 'GET /users':
        return { status: 200, body: [agent] };
      case 'GET /users/agent-names':
        return { status: 200, body: [{ id: agent.id, name: agent.name }] };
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
