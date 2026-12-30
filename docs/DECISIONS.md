# Decisions

- **Approved**: agreed with the owner. Do not change or ask again.
- **Proposed**: a sensible default the owner has not confirmed. Ask before relying on it.

To deviate from an approved decision, add a new Proposed row, explain why, and ask first.

## Approved

| # | Decision | Reason or consequence |
|---|---|---|
| A1 | pnpm monorepo with `packages/shared` | One contract for both apps |
| A2 | NestJS, PostgreSQL, Prisma | Owner's choice |
| A3 | Simplified Clean Architecture: `presentation`, `application`, `domain`, `infrastructure` in each module, no hexagonal ports | Easier to scale; must stay readable for someone new to it |
| A4 | `application` reaches the database through a repository interface | Storage can be replaced and use cases tested without a database |
| A5 | One file per use case | The file name says what it does |
| A6 | Descriptive names are a requirement | The owner must understand the code after a long break |
| A7 | Frontend: Feature-Sliced Design without `widgets` | No large block repeats across pages |
| A8 | All requests, keys and hooks in `src/services`, one file per entity | Same as `task-manager` |
| A9 | axios, TanStack Query, Zustand, Tailwind, shadcn/ui, Recharts through shadcn/ui charts | Zustand never duplicates server data |
| A10 | Sign-in with email and password, JWT in an httpOnly cookie | Scripts cannot read the token |
| A11 | Superseded by A39; do not restore "own tickets only" or 404 for another agent's ticket | |
| A12 | A ticket created by an agent is assigned to that agent | Otherwise its author could not see it |
| A13 | Only Admins assign tickets | |
| A14 | Agent transitions: one step forward, reopen to In Progress; Admin has no limits | See `SPEC.md` section 3 |
| A15 | Comments are blocked only in Resolved; Closed accepts them | Literal reading of the assessment |
| A16 | Deleting a ticket permanently removes comments and activity | No trace of the ticket remains |
| A17 | Separate pages for ticket details, creating and editing | Every ticket and form has a URL |
| A18 | Extras: charts, recent activity, Kanban board, dark theme, team page | |
| A19 | Board: 20 tickets per column with "Show more" | |
| A20 | Agent dashboard covers only their own tickets; "Assigned to me" counts Open and In Progress | Otherwise it would equal Total |
| A21 | Visual direction: calm and dense, amber accent, own design | Reference screenshots showed only which pages are needed |
| A22 | UI in English only | |
| A23 | Tests: API and business logic, key UI, a few Playwright scenarios | |
| A24 | One code-writing agent at a time; `architect` and `test-reviewer` are read-only | Same as `task-manager` |
| A25 | Commit only on request, in the owner's name, never with Claude as author or co-author | No push |
| A26 | Two checkpoints: after the architecture review and after the first screens | |
| A27 | When unsure, ask; never invent | |
| A28 | Docker Compose runs PostgreSQL and the whole application, API and frontend | The owner's answer at checkpoint 1; replaces P16 |
| A29 | In Compose the frontend is a production build served by nginx, which proxies `/api` to the API | Vite on the host remains for development |
| A30 | The lead commits after every finished stage, in the owner's name; still no push | The owner's standing request, 2026-12-30 |
| A31 | The frontend keeps its own copy of the demo accounts for the quick sign-in buttons | `packages/shared` stays schemas and types only |
| A32 | The Admin's "Unassigned" card counts only Open and In Progress tickets | What still needs an owner |
| A33 | A new comment updates the ticket's `updatedAt`, in the seed too | |
| A34 | Limits: password at least 8, name 100, title 200, description 10000, comment 5000; lists default to newest first; 10 recent activity entries | |
| A35 | The HTTP layer folder is called `presentation` | The owner's correction |
| A36 | Every API error, including unknown routes, uses the common error format | New codes are added to the contract |
| A37 | Keep the `PasswordHasher` interface | Layer rules stay without exceptions |
| A38 | Test-driven from stage 6 on and for every later fix: write the test, see it fail, write the code, move on only when all tests are green | The owner's request, 2026-12-30 |
| A39 | Replaces A11: a Support Agent reads every ticket, with its comments and history, but changes and comments only on tickets assigned to them; other attempts answer 403. The tickets page has "My tickets" (default) and "All tickets" tabs. Dashboard and statistics stay limited to their own tickets | The owner's change, 2026-12-30 |
| A40 | An assignee is required when a ticket is created: an Admin chooses one, an agent's ticket is assigned to them. An Admin may still unassign later | The owner's answer to the second review |
| A41 | Agents filter "All tickets" by assignee; every signed-in user may read the names and ids of support agents, nothing else about them | The specification requires the filter |
| A42 | Sign-in is limited to 10 attempts per minute per address with `@nestjs/throttler`; the limit is configurable for tests | |
| A43 | A build setting hides the demo accounts; they are shown by default | Set it to false before deploying |
| A44 | The ticket list omits descriptions; the table has a sortable "Created" column; titles sort alphabetically regardless of case | Second review |

## Approved at checkpoint 1

The "Alternative" column lists what was rejected.

| # | Decision | Alternative |
|---|---|---|
| P1 | Project name `support-desk`, packages `@support-desk/*` | Any other name |
| P2 | Rules live only in the backend `domain`; the API returns `allowedNextStatuses` and `permissions` | Share the rules through `packages/shared` |
| P3 | Tickets have a readable number, shown as `TKT-1024` | Show only the id |
| P4 | Also log `DETAILS_UPDATED` and `COMMENT_ADDED` | Log only creation, status, priority and assignee |
| P5 | Setting the status a ticket already has changes nothing and logs nothing | Answer with an error |
| P6 | The client sends the status it saw together with the new one; if the ticket has moved on, the answer is 409 with fresh data. Setting the current status (P5) is checked first | The last change wins |
| P7 | The session lasts 8 hours, without refresh tokens | Shorter session with refresh |
| P8 | Passwords are hashed with bcrypt; the Admin sets the first password when creating a user; at most 72 bytes, the bcrypt limit | |
| P9 | An Admin cannot be an assignee, so "Assigned to me" is replaced by "Unassigned" on the Admin dashboard, although the assessment lists that card | Show "Assigned to me: 0", or both cards |
| P10 | A closed or resolved ticket can still be edited | Make it read-only until reopened |
| P11 | Font: Geist | |
| P12 | Demo passwords are shown on the sign-in page and in the README, marked as demo only | |
| P13 | "Resolved over time" counts a currently Resolved or Closed ticket once, on the day of its latest move to Resolved; days are UTC | Count every resolution; use the browser time zone |
| P14 | The `status` list parameter accepts several values, so "Assigned to me" can link to Open and In Progress | The card is not a link |
| P15 | New packages: `@nestjs/jwt`, `cookie-parser`, `bcrypt`; tooling: `tsx`, `jsdom`, `@testing-library/user-event`, `@hookform/resolvers`, `eslint-plugin-react-hooks`, `@fontsource-variable/geist` | Other packages |
| P17 | Creating a ticket with an assignee logs only `TICKET_CREATED` | Also log `ASSIGNEE_CHANGED` |
| P18 | The board view hides and ignores the status filter | The filter leaves only that column |

## Approved at completion

The owner kept the current behaviour. The "Alternative" column lists what was rejected.

| # | Decision | Alternative |
|---|---|---|
| P19 | Concurrent edits of fields other than status: the last write wins | Detect the conflict and answer 409 |
| P20 | Emails with a non-Latin domain are rejected | Accept them |
| P21 | Text typed in a form is lost when the session expires | Keep it until the user signs in again |

