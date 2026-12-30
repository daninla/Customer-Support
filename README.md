# Support Desk

A customer support ticketing system: a NestJS API, a React application and PostgreSQL in one pnpm monorepo.

## Requirements

- Node.js 22.12 or newer (developed on 24)
- pnpm 12
- Docker with Compose

## Run the whole application

```bash
cp .env.example .env
```

Replace `JWT_SECRET` in `.env` with the output of `openssl rand -hex 32`; the API refuses to start with the placeholder. If a port is taken, change `POSTGRES_PORT`, `API_PORT` or `WEB_PORT` there.

```bash
docker compose up -d --build
docker compose exec api pnpm db:seed
```

Open http://localhost:8080. The API applies database migrations when it starts. Running the seed again replaces the seeded tickets, including edits made to them.

## Develop

`DATABASE_URL` in `.env` must use the same port as `POSTGRES_PORT`.

```bash
pnpm install
docker compose up -d postgres
pnpm --filter @support-desk/shared build
pnpm --filter @support-desk/backend build
pnpm --filter @support-desk/backend db:migrate
pnpm --filter @support-desk/backend db:seed
pnpm dev
```

The application is at http://localhost:5173 and the API at http://localhost:3000/api. Stop the `api` container first if it is running, because both use the same port.

## Demo accounts

For local demonstration only. The sign-in page has a button for each of them.

| Role          | Email                       | Password        |
| ------------- | --------------------------- | --------------- |
| Admin         | admin@support-desk.example  | `DemoAdmin123!` |
| Support agent | maksym@support-desk.example | `DemoAgent123!` |
| Support agent | sofia@support-desk.example  | `DemoAgent123!` |
| Support agent | andrii@support-desk.example | `DemoAgent123!` |
| Support agent | daria@support-desk.example  | `DemoAgent123!` |

## Commands

| Command          | What it does                                                                         |
| ---------------- | ------------------------------------------------------------------------------------ |
| `pnpm lint`      | ESLint, including the layer boundaries                                               |
| `pnpm typecheck` | TypeScript in strict mode                                                            |
| `pnpm test`      | Unit, integration and component tests; needs PostgreSQL running                      |
| `pnpm test:e2e`  | Playwright scenarios on their own database; needs PostgreSQL and ports 3100 and 5174 |
| `pnpm build`     | Production builds                                                                    |
| `pnpm format`    | Prettier                                                                             |

Before the first `pnpm test:e2e`, install the browser with `pnpm exec playwright install chromium`.

## Architecture

```
apps/backend      NestJS 12, Prisma 7, PostgreSQL
apps/frontend     React 19, Vite 8, React Router 8, Tailwind CSS 4, shadcn/ui
packages/shared   Zod schemas and types: the API contract
e2e               Playwright scenarios
```

- **Backend:** every module has `presentation` (HTTP), `application` (one file per use case), `domain` (plain rules) and `infrastructure` (Prisma). Use cases reach the database through an interface declared in `domain`.
- **Frontend:** Feature-Sliced Design without `widgets`: `app`, `pages`, `features`, `entities`, `services`, `shared`, importing downwards only. All requests live in `services`.

Details: [architecture](docs/ARCHITECTURE.md), [API](docs/API.md), [database](docs/DATABASE.md).

## Business rules

- There are two roles: Admin and Support Agent.
- Everybody signed in reads every ticket. An agent changes and comments only on tickets assigned to them.
- A ticket created by an agent is assigned to that agent. Only an Admin assigns and deletes tickets and manages users.
- An agent moves a ticket Open → In Progress → Resolved → Closed, and may reopen a Resolved or Closed one to In Progress. An Admin may set any status.
- A Resolved ticket takes no comments until it is reopened.
- Every change is written to the ticket history in the same transaction.
- Deleting a ticket permanently deletes its comments and history.

## Decisions and trade-offs

The full list is in [docs/DECISIONS.md](docs/DECISIONS.md). The main ones:

| Decision                                                                                | Trade-off                                                                             |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Rules live only in the backend; responses carry `allowedNextStatuses` and `permissions` | The frontend cannot drift from the rules, but depends on the API to know what to show |
| A JWT in an httpOnly cookie, valid for 8 hours                                          | Scripts cannot read it; there is no refresh or server-side revocation                 |
| A status change names the status the client saw                                         | Stale screens get a conflict; other fields are last write wins                        |
| Repository interfaces, no further ports                                                 | Little indirection, while use cases stay testable without a database                  |
| "Resolved over time" counts the latest resolution of a ticket, by UTC day               | Simple, but history shifts when a ticket is reopened                                  |

## Out of scope

Notifications, attachments, customer accounts, SLAs, tags, password reset, refresh tokens, other languages, data export, and deleting users.
