# Progress

The lead agent updates this file after every stage. Write only what was actually done and observed.

**Current stage:** Complete
**Waiting for the user:** nothing

| Stage | Status |
|---|---|
| 0 Architecture review | Done |
| Checkpoint 1 | Approved |
| 1 Scaffold | Done |
| 2 Contract, schema and seed | Done |
| 3 Sign-in and users API | Done |
| 4 Tickets API | Done |
| 5 Comments, activity and statistics API | Done, reviewed |
| 6 First screens | Done |
| Checkpoint 2 | Approved |
| 7 Ticket page and forms | Done |
| 8 Kanban board | Done |
| 9 Dashboard and team | Done |
| 10 E2E and final review | Done |

## Log

Add an entry per stage, newest first:

```
### Stage N: name (date)
Done:
Checks run and results:
Problems found and fixed:
Not verified:
```

### Second review fixes (2026-12-30)
Done: comment draft race, case-insensitive title sort, required assignee, agent assignee filter, login limit, demo accounts switch, security headers, body limit, non-root API image, lighter list and trend queries, stale docs (A40-A44).
Checks run and results: lint, typecheck, test, build, format check, E2E pass.
Not verified: comment race, agent filter and the 429 message were checked in component tests only. The owner's earlier create/edit errors remain not reproduced.

### Stage 10: E2E and final review (2026-12-30)
Done: Playwright scenarios, README, final review by `test-reviewer`.
Checks run and results: lint, typecheck, unit, integration and component tests, build, format check, E2E pass; from a clean clone: Compose up, seed, host migrate, seed and tests pass.
Problems found and fixed: README build order, stale edit form, untested length limits.
Also: every screen walked by script for an admin and an agent at 375 and 1440 px in both themes (no errors or horizontal overflow; three screenshots viewed); a status change reached the list, board, history and dashboard; `pnpm dev` serves the app and signs in.
Fixed after that: nginx let a browser reuse an old build after a rebuild.
Not verified: real phones, other browsers, screen readers. The owner reported errors when creating and editing tickets; not reproduced.
Known limits: emails with a non-Latin domain are rejected; typed text is lost when the session expires.

### Stage 9: Dashboard and team (2026-12-30)
Done: dashboard as the start page, Admin-only team page with the create-user form.
Checks run and results: lint, typecheck, test, build, format check pass; numbers matched SQL for the admin and one agent; screenshots at 375, 768, 1440 in both themes.
Not verified: real devices, other browsers, screen readers.

### Stage 8: Kanban board (2026-12-30)
Done: table/board switch, columns with "Show more", drag by mouse, touch and keyboard, status menu, rollback with a message.
Checks run and results: lint, typecheck, test, build, format check pass; headless Chrome drags at 375 and 1440 in both themes.
Problems found and fixed: one headless run hung, cause unknown.
Not verified: 768 px, real phones, other browsers, screen readers.

### Stage 7: Ticket page and forms, plus A39 (2026-12-30)
Done: agents read all tickets and change only their own, with "My tickets" and "All tickets" tabs; ticket, create and edit pages; comments, history, delete.
Checks run and results: lint, typecheck, test, build, format check pass; headless Chrome at 375 and 1440.
Not verified: 768 px, dark theme on the new screens, other browsers. Signing out with unsaved changes does not warn.

### Stage 6: First screens (2026-12-30)
Done: theme, layout, sign-in, tickets table with filters, search, sorting, pagination and states.
Checks run and results: lint, typecheck, test, build, format check pass; Compose build and seed; lead saw sign-in and the ticket list in the browser.
Problems found and fixed: none in the lead review.
Not verified: real devices, other browsers, screen readers; error and empty states only in tests. The build warns of a chunk over 500 kB.

### Review after stage 5 (2026-12-30)
Done: `test-reviewer` found no critical, high or medium defects; two low ones and three test gaps fixed test-first.
Checks run and results: lint, typecheck, test, build, format check pass.
Not verified: E2E.

### Stage 5: Comments, activity and statistics API (2026-12-30)
Done: comments, activity and statistics endpoints; seed bumps `updatedAt` for comments.
Checks run and results: lint, typecheck, test, build, format check pass.
Not verified: comments and activity against Compose (integration tests only).

### Stage 4: Tickets API (2026-12-30)
Done: ticket endpoints, transitions, permissions, activity in the same transaction, common error format for every error.
Checks run and results: lint, typecheck, test, build, format check pass.
Problems found and fixed: nginx answered large bodies with HTML; its limit is now left to the API.
Not verified: E2E (not written yet). Seed does not yet follow A33.

### Stage 3: Sign-in and users API (2026-12-30)
Done: login, logout, current user, guards, error filter, users; integration tests on a `_test` database. Folder `presenter` renamed to `presentation`.
Checks run and results: lint, typecheck, test, build, format check pass. `pnpm test` needs PostgreSQL.
Problems found and fixed: unknown routes answer in NestJS's format; fixed in stage 4 (A36).
Not verified: the `Secure` cookie over real HTTPS.

### Stage 2: Contract, schema and seed (2026-12-30)
Done: Zod contract in `packages/shared`, Prisma schema, migration `0001_init`, repeatable seed, API image runs migrations at start.
Checks run and results: lead reran lint, typecheck, test, build, format check: pass. Implementer: migrate and seed twice on an empty database and in the Compose `api` container.
Problems found and fixed: none in review.
Not verified: `pnpm dev`. Reseeding replaces seeded tickets, including edits made to them.

### Stage 1: Scaffold (2026-12-30)
Done: pnpm workspace, strict TypeScript 6, ESLint boundary rules, Prettier, Vitest, Compose (postgres, api, web on nginx), `.env.example`, git and the commit hook.
Checks run and results: lint, typecheck, test (3 tests), build and format check pass; `docker compose up` serves web and API; Vite dev server answers; wrong imports fail lint; the hook rejects a Claude co-author.
Problems found and fixed: the shadcn CLI did not add `class-variance-authority` and `radix-ui`; it now uses shadcn's own `cn` package instead of `clsx` and `tailwind-merge`.
Not verified: nothing for this stage.

### Stage 0: Architecture review (2026-12-30)
Done: `architect` reviewed the documents; contradictions fixed in ARCHITECTURE, DATABASE and API; new proposals P13-P18.
Checks run and results: Node 24.24.0, pnpm 12.29.0, Docker server 29.10.1 running, global git identity set. npm registry: NestJS 12.8, React Router 8.5, Vite 8.4, Prisma client 7.10.
Problems found and fixed: layer rules contradicted the code samples; visibility and comment rules had no single owner; activity writing was described two ways.
Not verified: installation and runtime compatibility. TypeScript must be pinned to 6.0 (latest 7.1 is outside typescript-eslint's range) and Prisma to 7 (latest is 8).
