# Specification

What the product does. Requirements marked **[A]** come from the assessment. Requirements marked **[+]** were agreed with the owner on top of it. How it is built is in `ARCHITECTURE.md`; why is in `DECISIONS.md`.

## 1. Roles and visibility

| Action | Admin | Support Agent |
|---|---|---|
| See tickets, their comments and history | All | All, read-only for tickets not assigned to them [+] |
| Create a ticket | Yes, assignee optional | Yes, assigned to themselves automatically [+] |
| Edit a ticket | All | Only assigned to them [A] |
| Change status | Any status to any other [+] | Only the transitions in section 3 [+] |
| Change priority | All | Only assigned to them |
| Assign or reassign | To any support agent [A] | No [+] |
| Comment | All visible tickets | Only assigned to them |
| Delete a ticket | Yes [A] | No |
| Manage users and see the team page | Yes [+] | No |

An agent who tries to change or comment on a ticket assigned to someone else gets 403. When an Admin reassigns a ticket, the previous agent can still read it but no longer change it. The tickets page gives an agent two tabs: "My tickets" (default) and "All tickets".

## 2. Tickets

Fields [A]: ID, title, description, status, priority, customer name, customer email, assigned agent, creation date, last updated date.

- **T1** Create a ticket. New tickets start as Open. [A]
- **T2** List tickets with filters by status, priority and assignee, search by title or customer email, sorting and pagination. [A]
- **T3** See ticket details. [A]
- **T4** Update title, description, priority and customer details. [A]
- **T5** Assign, reassign or unassign. Only a Support Agent can be an assignee. [A]
- **T6** Change status and priority. Both must always be valid values. [A]
- **T7** Delete a ticket. Its comments and activity are deleted with it, permanently. [A][+]

## 3. Status transitions

Support Agent:

| From | Allowed to |
|---|---|
| Open | In Progress |
| In Progress | Resolved |
| Resolved | Closed, In Progress (reopen) |
| Closed | In Progress (reopen) |

Admin: any status to any other status.

## 4. Comments

- **C1** Add a comment to a ticket and read its comment history. [A]
- **C2** A Resolved ticket does not accept new comments until it is reopened. [A]
- **C3** Open, In Progress and **Closed** tickets accept comments. Closed is allowed deliberately, by the owner's decision. [+]

## 5. Activity history

- **H1** Every important change creates an activity entry stored in the database: ticket created, status changed, priority changed, assignee changed. [A]
- **H2** An entry records who did it, what changed, the old value, the new value and when. [+]
- **H3** The change and its entry are saved together or not at all. [+]
- **H4** The ticket page shows its history in chronological order, next to the comments. [A][+]

## 6. Users and sign-in

- **U1** Users have a name, email and role: Admin or Support Agent. Create and retrieve users. [A]
- **U2** Seeded users. [A]
- **U3** Sign-in with email and password. The JWT is kept in an httpOnly cookie. [+]
- **U4** The sign-in page has quick sign-in buttons for the seeded demo users. [+]

## 7. Screens

All UI is in English, responsive, with light and dark themes.

### Sign in
Email, password, quick sign-in buttons.

### Dashboard
- Statistic cards: total, open, in progress, resolved, assigned to me. [A]
- Charts: tickets created and resolved over time, distribution by status, distribution by priority. [+]
- Recent activity feed. [+]
- For a Support Agent every number, chart and feed entry covers only their own tickets, and "Assigned to me" counts only active ones: Open and In Progress. [+]

### Tickets
- Table with filters, search, sorting and pagination; everything is kept in the URL. [A]
- Switch between table and Kanban board. [+]
- Board: one column per status, 20 tickets per column with "Show more", dragging changes status and only allowed columns accept the drop. [+]
- The assignee filter is shown to Admins only; an agent switches between the "My tickets" and "All tickets" tabs.

### Ticket page
A separate page with its own URL: description and comments on the left, details and activity history on the right. Status, priority and assignee can be changed here. [A][+]

### Create ticket, Edit ticket
Separate pages. [+]

### Team (Admin only)
Agents with their current workload, and a form to create a user. [+]

Every screen has loading, empty and error states. [A]

## 8. API and quality

- Validate incoming data; handle errors in one consistent format. [A]
- Automated tests cover ticket creation and updates, status transitions, role permissions, comment creation and activity generation. [A]
- Component tests for key UI and a few browser scenarios. [+]

## 9. Out of scope

Email or real-time notifications, attachments, customer accounts, SLA and due dates, categories and tags, password reset, refresh tokens, multiple languages, data export, deleting or deactivating users.
