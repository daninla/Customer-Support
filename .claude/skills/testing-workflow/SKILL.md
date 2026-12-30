---
name: testing-workflow
description: Use when adding tests, debugging failing checks or verifying the application.
---

# Testing workflow

Test names describe the rule: `rejects a new comment while the ticket is Resolved`.

## Backend unit tests
- Status transitions: every pair of statuses for both roles.
- Permissions: every action for an Admin, the assigned agent and another agent.
- Use cases with a fake repository, including that nothing is saved when a rule is broken.

## Backend integration tests
Supertest with a separate PostgreSQL database that the tests migrate themselves. Refuse to run if the database name does not end in `_test`.
- Ticket creation, updates, assignment and validation errors.
- Another agent's ticket can be read, answers 403 for editing, status and comments, and is absent from the agent's statistics.
- An agent cannot delete or assign, and gets 403.
- Every kind of change creates exactly one correct activity entry; a rejected change creates none.
- Comments: rejected in Resolved, accepted again after reopening, accepted in Closed.
- Deleting a ticket removes its comments and activity.
- Filters, search, sorting and pagination, also combined.
- Two simultaneous status changes: one succeeds, the other gets 409.

## Frontend tests
Vitest and Testing Library. Replace the network under axios, not the hooks. Test what the user sees and does:
- filters update the URL and return to page 1;
- loading, empty, nothing found and error with retry;
- form validation and server errors next to fields;
- actions appear according to `permissions`;
- a failed board move returns the card.

## E2E
Playwright against a separate, freshly seeded database:
1. Admin signs in, creates a ticket, assigns it to an agent, sees it in the table, and later deletes it.
2. The agent signs in, sees their own tickets under "My tickets" and reads others under "All tickets", moves the ticket to In Progress and Resolved, cannot comment, reopens it, comments, and sees the whole history in order.
3. The agent moves a card on the board; a forbidden column does not accept it.

Use role and label locators and auto-waiting assertions. No fixed delays. Tests do not depend on each other's order.

## Debugging
Find the cause before changing anything. Never delete, skip or weaken a test to make it pass. If the test and the specification disagree, the specification decides; if it is silent, ask.

## Final verification
Run and record the exact commands for format, lint, typecheck, unit, integration, E2E, build, and migration plus seed on an empty database. Mark clearly what could not run and why.
