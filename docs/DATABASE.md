# Database

PostgreSQL with Prisma 7. This is the target schema; the real one lives in `apps/backend/prisma/schema.prisma` and this file is updated together with it.

```mermaid
erDiagram
  User ||--o{ Ticket : "is assigned"
  User ||--o{ Comment : writes
  User ||--o{ ActivityEntry : performs
  Ticket ||--o{ Comment : has
  Ticket ||--o{ ActivityEntry : has
```

```prisma
enum UserRole {
  ADMIN
  SUPPORT_AGENT
}

enum TicketStatus {
  OPEN
  IN_PROGRESS
  RESOLVED
  CLOSED
}

enum TicketPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

enum ActivityType {
  TICKET_CREATED
  STATUS_CHANGED
  PRIORITY_CHANGED
  ASSIGNEE_CHANGED
  DETAILS_UPDATED
  COMMENT_ADDED
}

model User {
  id              String          @id @default(uuid()) @db.Uuid
  name            String
  email           String          @unique
  passwordHash    String
  role            UserRole
  createdAt       DateTime        @default(now())
  assignedTickets Ticket[]
  comments        Comment[]
  activityEntries ActivityEntry[]
}

model Ticket {
  id              String          @id @default(uuid()) @db.Uuid
  number          Int             @unique @default(autoincrement())
  title           String
  description     String
  status          TicketStatus    @default(OPEN)
  priority        TicketPriority  @default(MEDIUM)
  customerName    String
  customerEmail   String
  assigneeId      String?         @db.Uuid
  assignee        User?           @relation(fields: [assigneeId], references: [id], onDelete: Restrict)
  createdAt       DateTime        @default(now())
  updatedAt       DateTime        @updatedAt
  comments        Comment[]
  activityEntries ActivityEntry[]

  @@index([assigneeId, status])
  @@index([status, updatedAt])
  @@index([priority])
  @@index([createdAt])
}

model Comment {
  id        String   @id @default(uuid()) @db.Uuid
  body      String
  ticketId  String   @db.Uuid
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  authorId  String   @db.Uuid
  author    User     @relation(fields: [authorId], references: [id], onDelete: Restrict)
  createdAt DateTime @default(now())

  @@index([ticketId, createdAt])
}

model ActivityEntry {
  id            String       @id @default(uuid()) @db.Uuid
  type          ActivityType
  previousValue String?
  newValue      String?
  ticketId      String       @db.Uuid
  ticket        Ticket       @relation(fields: [ticketId], references: [id], onDelete: Cascade)
  actorId       String       @db.Uuid
  actor         User         @relation(fields: [actorId], references: [id], onDelete: Restrict)
  createdAt     DateTime     @default(now())

  @@index([ticketId, createdAt])
  @@index([createdAt])
}
```

## Rules

- **Ticket titles** use an ICU collation, so that sorting by title ignores letter case.
- **Deleting a ticket** permanently removes its comments and activity through the database cascade. Its entries therefore also disappear from the recent activity feed.
- **Every ticket change** locks the ticket row, checks that the user may still change it, reads the previous values and writes its `ActivityEntry` rows in one transaction.
- **Changing status** updates the row only where the status still equals the value that was read. Zero updated rows means somebody was faster: answer 409.
- **Adding a comment** checks inside its transaction, with the ticket row locked, that the ticket is not Resolved.
- **Emails** are trimmed and stored in lower case.
- **Assignee** must be a `SUPPORT_AGENT`. PostgreSQL does not enforce this; the use case does.

## Activity values

| Type | previousValue | newValue |
|---|---|---|
| TICKET_CREATED | null | null |
| STATUS_CHANGED | old status | new status |
| PRIORITY_CHANGED | old priority | new priority |
| ASSIGNEE_CHANGED | old agent name or null | new agent name or null |
| DETAILS_UPDATED | null | changed field names, comma separated |
| COMMENT_ADDED | null | null |

The agent's name, not the id, is stored so that history stays readable on its own.

## Seed

Repeatable: running it twice gives the same result. It creates 1 Admin, 4 Support Agents and about 60 tickets spread over the last 30 days, in all statuses and priorities, some unassigned, with comments and matching activity. At least one status has more than 20 tickets for a single agent so that "Show more" can be checked. The history of every ticket must be consistent with its current status and dates. If the seed sets ticket numbers itself, it also moves the number sequence past them.
