# Architecture

## Repository

```
apps/
  backend/        NestJS REST API
  frontend/       React + Vite
packages/
  shared/         Zod schemas and types: the API contract
e2e/              Playwright scenarios
docs/
docker-compose.yml
```

pnpm workspaces. `packages/shared` contains only Zod schemas, inferred types and enums. It never imports React, NestJS or Prisma, and it holds no business rules.

## Stack

The major versions are the ones already proven together in the owner's `task-manager` project.

| Area | Choice |
|---|---|
| Runtime | Node.js 22 or 24, TypeScript 6, ES modules |
| Backend | NestJS 12 on Express |
| Database | PostgreSQL in Docker, Prisma 7 with `@prisma/adapter-pg` |
| Validation | Zod 4 |
| Frontend | React 19, Vite 8, React Router 8 |
| UI | Tailwind CSS 4, shadcn/ui, lucide-react |
| Charts | Recharts through the shadcn/ui `chart` component |
| Requests and server state | axios, TanStack Query 5 |
| Shared UI state | Zustand 5 |
| Forms | React Hook Form with the Zod resolver |
| Table and board | TanStack Table, dnd-kit |
| Tests | Vitest, Supertest, Testing Library, Playwright |

## Backend: simplified Clean Architecture

One folder per business capability, four folders inside each.

```
src/
  main.ts
  app.module.ts
  common/                 current-user decorator, guards, exception filter, Zod pipe
    domain/               DomainError and the CurrentUser type, plain TypeScript
  config/                 environment variables validated at start
  database/               PrismaService and the two Prisma fragments repositories share: ticket row lock, filter of the tickets statistics count
  modules/
    auth/  users/  tickets/  comments/  activity/  stats/
```

```
modules/tickets/
  presentation/
    tickets.controller.ts
    ticket-response.mapper.ts            domain ticket -> API response
  application/
    create-ticket.use-case.ts
    list-tickets.use-case.ts
    get-ticket.use-case.ts
    update-ticket-details.use-case.ts
    change-ticket-status.use-case.ts
    assign-ticket.use-case.ts
    delete-ticket.use-case.ts
  domain/
    ticket.ts                            the Ticket type
    ticket-status-transitions.ts         which status may follow which
    ticket-permissions.ts                who may do what
    ticket.errors.ts
    ticket.repository.ts                 interface + injection token
  infrastructure/
    prisma-ticket.repository.ts          the only file here that knows Prisma
  tickets.module.ts
```

### What each layer is for

| Layer | Question it answers | May import |
|---|---|---|
| `presentation` | How does this look over HTTP? | `application`, `domain`, shared schemas |
| `application` | What steps make up this scenario? | `domain`, NestJS dependency injection decorators |
| `domain` | What are the rules? | Shared types and `common/domain` |
| `infrastructure` | How is it stored? | `domain`, Prisma |

- `domain` is plain TypeScript: functions and types, no NestJS, no Prisma.
- `application` depends on the repository interface, never on the Prisma class. The module file connects the two.
- A module uses another module only through what that module exports: a use case, a repository token, or its `domain` types and rules.
- Who may change a ticket, and whose tickets statistics count, are rules in `tickets/domain/ticket-permissions.ts`; repositories build their queries from them.
- Whether a ticket accepts comments is one `domain` function, used both for `canComment` and by the repository inside the locked transaction.
- A small module may leave a folder out if it would be empty. Do not create placeholder files.

### Left out on purpose
Generic ports and adapters, CQRS, event buses, domain events, aggregates, value-object classes, base classes for use cases or repositories, unit-of-work abstractions.

### Path of one request: change status

1. `AuthGuard` reads the cookie, verifies the JWT and puts the current user on the request.
2. `TicketsController` validates the body with the shared schema and calls `ChangeTicketStatusUseCase`.
3. The use case loads the ticket; nothing found means `TicketNotFoundError`. A ticket assigned to someone else is refused with `ActionNotAllowedError`.
4. `ensureStatusTransitionIsAllowed` from `domain` checks the rule.
5. The repository saves the new status and the activity entry in one transaction, only if the status is still the one that was read.
6. The mapper builds the response. `DomainErrorFilter` turns any domain error into the common error format.

### Activity
Every repository method that changes a ticket writes the matching activity entries itself, in the same transaction. No method saves a change without them. The `activity` module only reads history.

### Rules reach the frontend as data
Each ticket response contains `allowedNextStatuses` and `permissions`, calculated by `domain` for the current user. The frontend never repeats the rules, and the backend still checks every request.

## Frontend: Feature-Sliced Design without `widgets`

```
src/
  app/         entry, router, providers, layout with the sidebar, query client, theme styles
  pages/       one component per route, composition only
  features/    user actions: ticket-form, ticket-filters, change-ticket-status, assign-ticket,
               change-ticket-priority, delete-ticket, add-comment, ticket-board, create-user, sign-in
  entities/    how a thing looks: ticket, comment, activity, user
  services/    all server work
  shared/      ui (shadcn/ui), lib, config, api error, UI stores
```

Tests live in `apps/frontend/test`, one folder per screen, with shared helpers in `test/support`.

Imports go downwards only: `app → pages → features → entities → services → shared`. Slices on the same layer do not import each other; a page combines them. Files in `services` may import each other's query keys. Handling of 401 is wired in `app` and ignores `INVALID_CREDENTIALS`. The role may be read for routes, navigation, the assignee filter and the assignee field of the create form.

`widgets` is left out because no large block repeats on several pages: charts live on the dashboard, the board on the tickets page, history on the ticket page, and the sidebar in `app`. Add the layer when a block is really needed on a second page.

### `services`: one place for all requests
The pattern from `task-manager`:

```
services/
  api.service.ts          one axios instance and request<T>()
  auth.service.ts  user.service.ts  ticket.service.ts
  comment.service.ts  activity.service.ts  stats.service.ts
```

One file per entity holds its query keys, queries and mutations as hooks. axios is not used anywhere else, and components never call `useQuery` or `useMutation` directly.

### Where state lives

| State | Place |
|---|---|
| Anything from the API, including the current user | TanStack Query |
| Filters, search, sorting, page, table or board | URL |
| Theme, collapsed sidebar | Zustand, saved in localStorage |
| Form fields | React Hook Form |
| Everything else | `useState` next to where it is used |

## Local environment

- Vite proxies `/api` to the backend, so the cookie is same-origin and CORS is not needed.
- `docker compose` runs PostgreSQL, the API and the frontend. For development the frontend can also run with Vite on the host.
- Integration and E2E tests use their own database, never the development one.
