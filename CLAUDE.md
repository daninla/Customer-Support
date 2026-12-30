# Project instructions

## Goal
Build the customer support ticketing system described in `docs/SPEC.md`. Before any implementation read `docs/SPEC.md`, `docs/DECISIONS.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md` and `docs/PLAN.md`.

Talk to the user in Ukrainian. Write code, comments, docs, UI copy and commit messages in English.

## Commits: strict rules
- Do not commit unless the user explicitly asks. Never push.
- Every commit belongs to the user alone. Use the existing `git config user.name` and `user.email`. If they are not set, ask the user; never invent or change them, and never pass `--author`.
- Claude must never appear as author, committer or co-author. No `Co-Authored-By` trailer for an AI, no "Generated with Claude Code", no session links, no mention of AI in commit messages or PR text.
- `.claude/settings.json` turns attribution off and `.githooks/commit-msg` rejects violations. Never bypass the hook (`--no-verify`) and never weaken either file.
- Use Conventional Commits: `feat(tickets): add status transitions`.

## When you are not sure, ask
- Do not invent requirements, behaviour or architecture. If something is missing, ambiguous or contradictory, stop that piece of work and ask the user with 2–4 concrete options and their trade-offs.
- Saying "I don't know" or "I'm not sure" is correct and expected.
- Ask about: product behaviour, permissions, data model, architecture, a new dependency, or any deviation from `docs/DECISIONS.md`.
- Do not ask about facts you can verify yourself in the code or official documentation.
- Subagents cannot ask the user. They return an `OPEN QUESTIONS` section, and the lead agent asks. No answer is not approval.
- Record every answer in `docs/DECISIONS.md`.

## Workflow
- The lead agent owns planning, documentation, integration, progress tracking and final verification.
- Work in small, verifiable stages from `docs/PLAN.md`. Never run two code-writing agents at the same time, and do not edit code yourself while one is running.
- Before delegating, define the scope, the files and the acceptance criteria. Afterwards inspect the diff and run the checks before moving on.
- `architect` and `test-reviewer` are read-only.
- Keep `docs/PROGRESS.md` current after each stage.
- Stop for the user at exactly two checkpoints: after the architecture review (stage 0) and after the first frontend screens (stage 6). Between them, continue without waiting unless there is an open question.
- Never fabricate test results, command output, screenshots or completion status.

## Code must read like an explanation
The owner will return to this code after a long break and is new to Clean Architecture. Optimise for reading.
- A name says what the value holds or what the function does, so the reader never has to open the definition: `ticketsAssignedToCurrentAgent`, not `data`; `isReopeningResolvedTicket`, not `flag`; `ensureStatusTransitionIsAllowed`, not `check`.
- Avoid `data`, `item`, `res`, `tmp`, `info`, `handle`, `process`, `utils`, `helper` and abbreviations. Library-imposed names (`data` from TanStack Query) are renamed when destructured: `const { data: ticket } = useTicket(ticketId)`.
- Booleans start with `is`, `has`, `can` or `should`. Units go in the name: `tokenLifetimeInHours`.
- One file has one responsibility, and the file name says which.
- Comments explain why, not what.
- Add an abstraction only when it is in `docs/ARCHITECTURE.md` or already has two real uses.

## Engineering rules
- TypeScript strict mode. No `any`; use `unknown` and narrow it.
- Validate all external input at the API boundary with the shared Zod schemas.
- Backend: every module has `presentation`, `application`, `domain`, `infrastructure`. See the `backend-conventions` skill.
- Frontend: Feature-Sliced Design without `widgets`; all server work lives in `src/services`. See the `frontend-conventions` skill.
- Server state lives in TanStack Query. Zustand is only for shared client or UI state.
- Build the UI from shadcn/ui first. See the `ui-design` skill.
- Every page handles loading, empty, error and success states.
- Keep secrets out of Git. Provide `.env.example`, never a real `.env`.
- Look up the official documentation for the installed version before using an API you are not certain about (NestJS 12, Prisma 7, React Router 8, shadcn/ui, Recharts).

## Quality gates
Before declaring completion run format, lint, typecheck, unit, integration and E2E tests, production builds, and migrations plus seed on an empty database. If a check cannot run, say why and what remains unverified.
