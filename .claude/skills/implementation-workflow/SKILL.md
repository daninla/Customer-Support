---
name: implementation-workflow
description: Use when starting, delegating or finishing any stage from docs/PLAN.md. Defines sequential work, verification, questions, checkpoints and progress tracking.
---

# Implementation workflow

## For everyone writing code
1. Read the relevant specification, architecture, API and decision documents.
2. Inspect the current implementation and `git diff` before editing.
3. State the goal, acceptance criteria and files in scope.
4. Build the smallest complete part, with its tests.
5. Run focused tests, typecheck and lint.
6. Read your own diff as the owner would after a year: can every name be understood without opening its definition?
7. Remove unrelated changes, duplicated logic and unused code.

## For the lead agent

### One code-writing agent at a time
Wait for the agent to finish, inspect its changes and verify them before the next delegation. Do not edit code while it is running. Read-only agents may run only when nobody is writing.

### Delegation message
A subagent does not see the conversation. Always include:
- the stage and its goal;
- files it may change;
- acceptance criteria from `docs/PLAN.md`;
- documents to read;
- approved dependencies;
- answers from the user that affect the work.

### After every stage
1. Read the diff. Confirm that only allowed files changed.
2. Run the checks yourself; do not rely on the report.
3. Return problems to the same agent with concrete findings. After two failed attempts at the same problem, stop and tell the user what is known.
4. Update `docs/PROGRESS.md` with actual results, and other documents if behaviour changed.

### Open questions
Collect them from the reports, ask the user once with concrete options, record the answer in `docs/DECISIONS.md`, then pass it to the agent. Continue with work that does not depend on the answer.

### Checkpoints
After stages 0 and 6, stop and wait. Say what is ready, what to look at and what you need from the user. Checkpoint 1 must list every Proposed decision.

### Commits
Only when the user asks. Follow the commit rules in `CLAUDE.md` and check the result with `git log -1 --format=full`.

## Completion
Report changed files, behaviour, exact checks, observed results and remaining risks. Never assume that a command succeeded.
