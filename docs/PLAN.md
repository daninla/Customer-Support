# Plan

Stages run one after another. A stage is finished when its "Done when" holds, the diff has been reviewed, the checks are green and `PROGRESS.md` is updated.

| Stage | Who writes |
|---|---|
| 0 Architecture review | Nobody writes code; `architect` reviews |
| 1 Scaffold | Lead |
| 2 Contract, schema and seed | `backend-implementer` |
| 3 Sign-in and users API | `backend-implementer` |
| 4 Tickets API | `backend-implementer` |
| 5 Comments, activity and statistics API | `backend-implementer` |
| 6 First screens | `frontend-implementer` |
| 7 Ticket page and forms | `frontend-implementer` |
| 8 Kanban board | `frontend-implementer` |
| 9 Dashboard and team | `frontend-implementer` |
| 10 E2E and final review | Lead; `test-reviewer` reviews |

`test-reviewer` also reviews after stages 5 and 9. Findings go back to the agent that owns the code.

## 0. Architecture review
- `architect` checks the documents against each other and against `SPEC.md`.
- The lead fixes contradictions in the docs.
- **CHECKPOINT 1.** Show the user the architecture in brief, the findings and every Proposed decision. Update `DECISIONS.md` with the answers. No code before approval.

## 1. Scaffold
- Workspaces, strict TypeScript, ESLint, Prettier, Vitest, Docker Compose, `.env.example`, `.gitignore`.
- Empty NestJS and Vite apps, Tailwind and shadcn/ui.
- ESLint rules that enforce the layer boundaries: `domain` imports neither NestJS nor Prisma, `application` does not import `infrastructure`, frontend imports go downwards only, axios only in `services`.
- `git init` if needed, then `chmod +x .githooks/commit-msg` and `git config core.hooksPath .githooks`.
- **Done when** install, lint, typecheck, test and build pass; both apps start; a deliberately wrong import fails lint; `sh .githooks/commit-msg <file>` rejects a message with a Claude co-author.

## 2. Contract, schema and seed
- Zod schemas for every request and response in `API.md`; Prisma schema, first migration, seed.
- **Done when** migration and seed work on an empty database, and the seed can run twice.

## 3. Sign-in and users API
- Login, logout, current user, guards, error filter, users.
- **Done when** tests cover wrong credentials, a missing cookie, role restrictions, a duplicate email, and that `passwordHash` is never returned.

## 4. Tickets API
- All ticket endpoints, transitions, permissions, activity in the same transaction.
- **Done when** unit tests cover every pair of statuses for both roles, and integration tests cover create, update, assign, delete with cascade, filters, search, sorting, pagination, 403 for changing another agent's ticket, a concurrent status change, and an activity entry for every kind of change.

## 5. Comments, activity and statistics API
- **Done when** tests cover comments in all four statuses, chronological order, statistics limited to an agent's own tickets, and days without tickets returned as zero.
- Then `test-reviewer`.

## 6. First screens
- Theme tokens, light and dark, layout with sidebar, sign-in, tickets table with filters, search, sorting, pagination and all states.
- **Done when** it works against the real API at 375, 768 and 1440 px, and tests cover filters and states.
- **CHECKPOINT 2.** Start the app, give the address and sign-in details, and list what to look at in the UI and which files show the code style.

## 7. Ticket page and forms
- Details, status, priority, assignee, comments, activity, delete with confirmation, create and edit pages.
- **Done when** forms show server validation errors next to the fields, a Resolved ticket explains why comments are unavailable, and an agent never sees an action they cannot perform.

## 8. Kanban board
- Switch, columns, "Show more", dragging with mouse and keyboard, optimistic update.
- **Done when** forbidden columns do not accept a drop, and a failed change returns the card and explains why.

## 9. Dashboard and team
- Cards, charts, recent activity, agent workload, create user.
- **Done when** both roles see correct numbers checked against the seed, and charts are readable in both themes.
- Then `test-reviewer`.

## 10. E2E and final review
- Scenarios from the `testing-workflow` skill, README, `final-review` skill.
- **Done when** every requirement in `SPEC.md` is confirmed and the README works from a clean checkout.
