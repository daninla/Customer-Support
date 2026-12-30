---
name: backend-conventions
description: Use when creating or reviewing NestJS modules, controllers, use cases, domain rules, repositories, Prisma access, validation or REST endpoints.
---

# Backend conventions

The folder structure and layer table are in `docs/ARCHITECTURE.md`. This skill shows how the code looks.

## Where does this code go?

| You are writing | Folder | File |
|---|---|---|
| Route, status code, cookie, response shape | `presentation` | `tickets.controller.ts`, `ticket-response.mapper.ts` |
| Steps of one scenario | `application` | `assign-ticket.use-case.ts` |
| A rule you could explain without mentioning HTTP or SQL | `domain` | `ticket-permissions.ts` |
| A Prisma query | `infrastructure` | `prisma-ticket.repository.ts` |

## Domain: plain functions

```ts
// domain/ticket-status-transitions.ts
import type { TicketStatus, UserRole } from '@support-desk/shared';
import { StatusTransitionNotAllowedError } from './ticket.errors.js';

const ALL_STATUSES: readonly TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const AGENT_TRANSITIONS: Record<TicketStatus, readonly TicketStatus[]> = {
  OPEN: ['IN_PROGRESS'],
  IN_PROGRESS: ['RESOLVED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: ['IN_PROGRESS'],
};

export function getAllowedNextStatuses(
  currentStatus: TicketStatus,
  role: UserRole,
): readonly TicketStatus[] {
  if (role === 'ADMIN') return ALL_STATUSES.filter((status) => status !== currentStatus);
  return AGENT_TRANSITIONS[currentStatus];
}

export function ensureStatusTransitionIsAllowed(
  currentStatus: TicketStatus,
  requestedStatus: TicketStatus,
  role: UserRole,
): void {
  if (!getAllowedNextStatuses(currentStatus, role).includes(requestedStatus)) {
    throw new StatusTransitionNotAllowedError(currentStatus, requestedStatus);
  }
}
```

## Repository: interface in `domain`

```ts
// domain/ticket.repository.ts
export const TICKET_REPOSITORY = Symbol('TicketRepository');

export interface TicketRepository {
  findById(ticketId: string, user: CurrentUser): Promise<Ticket | null>;
  changeStatusAndLogActivity(change: TicketStatusChange): Promise<Ticket>;
}
```

- Methods are named after what the scenario needs, not after SQL.
- They take and return domain types. Prisma types never leave `infrastructure`.
- One method owns the whole transaction. Do not pass a transaction object through `application`.
- Every user reads every ticket; changing one is checked by `domain` permissions. Statistics filter by the assignee.

## Application: one scenario, one `execute`

```ts
// application/change-ticket-status.use-case.ts
@Injectable()
export class ChangeTicketStatusUseCase {
  constructor(
    @Inject(TICKET_REPOSITORY) private readonly ticketRepository: TicketRepository,
  ) {}

  async execute({ ticketId, requestedStatus, currentUser }: ChangeTicketStatusCommand): Promise<Ticket> {
    const ticket = await this.ticketRepository.findById(ticketId, currentUser);
    if (!ticket) throw new TicketNotFoundError();
    if (ticket.status === requestedStatus) return ticket;

    ensureStatusTransitionIsAllowed(ticket.status, requestedStatus, currentUser.role);

    return this.ticketRepository.changeStatusAndLogActivity({
      ticketId,
      previousStatus: ticket.status,
      newStatus: requestedStatus,
      changedByUserId: currentUser.id,
    });
  }
}
```

A use case reads like a list of steps. It knows nothing about requests, responses or status codes. Import the repository interface with `import type`: it does not exist at runtime.

## Presentation

- A controller method validates, calls one use case, maps the result. No conditions about business rules.
- Validate body, query and params with the shared Zod schemas through one small pipe. Do not add `class-validator`.
- The mapper adds `allowedNextStatuses` and `permissions` using `domain` functions.

## Module

```ts
providers: [
  ChangeTicketStatusUseCase,
  { provide: TICKET_REPOSITORY, useClass: PrismaTicketRepository },
],
exports: [TICKET_REPOSITORY],
```

## Errors
`domain` and `application` throw subclasses of `DomainError`, which carry a `code` from `docs/API.md`. One filter in `common` maps codes to HTTP statuses. Do not throw NestJS HTTP exceptions outside `presentation` and `common`.

## Prisma 7
- The connection URL is in `prisma.config.ts`, not in the schema; the client is created with `PrismaPg`.
- The client is generated into `src/generated` and is not committed.
- Select only the fields you need, and never select `passwordHash` outside sign-in.
- Avoid a query per row; load relations in the same query.

## Tests
- `domain`: unit tests without mocks.
- `application`: unit tests with a small hand-written fake repository.
- `presentation` and `infrastructure`: Supertest against a real test database.
