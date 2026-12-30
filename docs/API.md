# API

Base path `/api`, JSON. Every endpoint except `POST /auth/login` and `POST /auth/logout` requires the session cookie. The Zod schemas in `packages/shared` are the source of truth for shapes and limits. Unknown fields are ignored.

## Endpoints

| Method and path | Who | Purpose |
|---|---|---|
| `POST /auth/login` | Anyone | Check email and password, set the cookie, return the user |
| `POST /auth/logout` | Anyone | Clear the cookie, 204 |
| `GET /auth/me` | Signed in | Current user |
| `GET /users` | Admin | Users; filter `role` |
| `GET /users/agent-names` | Signed in | `{ id, name }` of every support agent |
| `GET /users/:userId` | Admin | One user |
| `POST /users` | Admin | Create a user |
| `GET /tickets` | Signed in | Page of tickets |
| `POST /tickets` | Signed in | Create a ticket |
| `GET /tickets/:ticketId` | Signed in | Ticket details |
| `PATCH /tickets/:ticketId` | Can edit it | Any subset of title, description, priority, customer name, customer email |
| `PATCH /tickets/:ticketId/status` | Can edit it | `{ "status": "RESOLVED", "expectedCurrentStatus": "IN_PROGRESS" }`; a stale expected status is 409 with `details.currentTicket` |
| `PATCH /tickets/:ticketId/assignee` | Admin | `{ "assigneeId": "uuid" }` or `null` |
| `DELETE /tickets/:ticketId` | Admin | Delete permanently, 204 |
| `GET /tickets/:ticketId/comments` | Signed in | Comments, oldest first |
| `POST /tickets/:ticketId/comments` | Admin or its assignee | Add a comment |
| `GET /tickets/:ticketId/activity` | Signed in | History, oldest first |
| `GET /stats/summary` | Signed in | Numbers for the cards |
| `GET /stats/ticket-trend` | Signed in | Created and resolved per day; `days`, default 30 |
| `GET /stats/distribution` | Signed in | Counts by status and by priority |
| `GET /stats/recent-activity` | Signed in | Latest entries |
| `GET /stats/agent-workload` | Admin | Active tickets per agent |

Every signed-in user reads every ticket. Changing or commenting requires being its assignee or an Admin (403 otherwise). Statistics for a Support Agent cover only tickets assigned to them. "My tickets" is `assigneeId=<own id>`.

## `GET /tickets`

| Parameter | Values |
|---|---|
| `status` | One or more statuses, comma separated: `OPEN,IN_PROGRESS` |
| `priority` | One enum value |
| `assigneeId` | Agent id or `unassigned` |
| `search` | Part of the title or customer email, case-insensitive |
| `sortBy` | `createdAt`, `updatedAt`, `priority`, `status`, `title` |
| `sortDirection` | `asc`, `desc` |
| `page`, `pageSize` | From 1; default 20, at most 100 |

Always add `id` as the last sort key so that pages do not overlap. The board requests every column separately with `status` and `pageSize=20`; "Show more" requests the next page.

List items have no `description`; `GET /tickets/:ticketId` returns it.

```json
{ "items": [], "page": 1, "pageSize": 20, "totalItems": 0, "totalPages": 0 }
```

## Ticket

```json
{
  "id": "0b7c…",
  "number": 1024,
  "title": "Cannot export invoices",
  "description": "…",
  "status": "IN_PROGRESS",
  "priority": "HIGH",
  "customerName": "Olena Koval",
  "customerEmail": "olena@example.com",
  "assignee": { "id": "77aa…", "name": "Maksym Bondar" },
  "createdAt": "2026-12-30T08:00:00.000Z",
  "updatedAt": "2026-12-30T09:15:00.000Z",
  "allowedNextStatuses": ["RESOLVED"],
  "permissions": { "canEdit": true, "canAssign": false, "canDelete": false, "canComment": true }
}
```

## Creating a ticket
- Admin must pass `assigneeId`.
- For a Support Agent the server sets the assignee to them. Passing another agent's id is 403.

## Errors

```json
{ "code": "STATUS_TRANSITION_NOT_ALLOWED", "message": "An open ticket cannot be moved to Closed.", "details": null }
```

| HTTP | Codes |
|---|---|
| 400 | `VALIDATION_FAILED`, with `details` listing `{ field, message }` |
| 401 | `NOT_AUTHENTICATED`, `INVALID_CREDENTIALS` |
| 403 | `ACTION_NOT_ALLOWED` |
| 404 | `TICKET_NOT_FOUND`, `USER_NOT_FOUND`, `ROUTE_NOT_FOUND` |
| 413 | `PAYLOAD_TOO_LARGE` |
| 415 | `UNSUPPORTED_MEDIA_TYPE` |
| 429 | `TOO_MANY_REQUESTS` |
| 409 | `STATUS_TRANSITION_NOT_ALLOWED`, `TICKET_RESOLVED`, `TICKET_CHANGED_MEANWHILE`, `EMAIL_ALREADY_USED` |
| 422 | `ASSIGNEE_IS_NOT_AGENT` |
| 500 | `INTERNAL_ERROR`, without internal details |

`INVALID_CREDENTIALS` is the same for an unknown email and a wrong password. `passwordHash` never appears in a response.

## Cookie
httpOnly, `SameSite=Lax`, `Path=/`, `Secure` in production.
