---
name: frontend-conventions
description: Use when building or reviewing React pages, features, entities, services, forms, API calls, query caching, routing or client state.
---

# Frontend conventions

The layers and state table are in `docs/ARCHITECTURE.md`. This skill shows how the code looks.

## Where does this code go?

| You are writing | Layer | Example |
|---|---|---|
| A route | `pages` | `TicketPage.tsx` |
| Something the user does | `features` | `features/change-ticket-status/TicketStatusSelect.tsx` |
| How a thing looks, without actions | `entities` | `entities/ticket/TicketPriorityLabel.tsx` |
| A request, query key, query or mutation | `services` | `ticket.service.ts` |
| A shadcn/ui component or generic code | `shared` | `shared/ui/button.tsx` |

Configure `components.json` so that the shadcn/ui CLI writes to `shared/ui`. Keep the file names it generates.

## Services

```ts
// services/ticket.service.ts
export const ticketKeys = {
  all: ['tickets'] as const,
  lists: () => [...ticketKeys.all, 'list'] as const,
  list: (filters: TicketFilters) => [...ticketKeys.lists(), filters] as const,
  detail: (ticketId: string) => [...ticketKeys.all, 'detail', ticketId] as const,
};

export function useTicket(ticketId: string) {
  return useQuery({
    queryKey: ticketKeys.detail(ticketId),
    queryFn: ({ signal }) => request<Ticket>({ url: `/tickets/${ticketId}`, signal }),
  });
}

export function useChangeTicketStatus(ticketId: string) {
  const refreshTicketAndRelatedData = useRefreshTicketAndRelatedData(ticketId);
  return useMutation({
    mutationFn: (status: TicketStatus) =>
      request<Ticket>({ method: 'PATCH', url: `/tickets/${ticketId}/status`, data: { status } }),
    onSettled: refreshTicketAndRelatedData,
  });
}
```

- `request<T>()` in `api.service.ts` is the only code that touches axios. It turns failures into `ApiError` with `status`, `code`, `message` and `details`.
- A ticket change also makes lists, board columns, activity and statistics out of date. Refresh all of them from one place.
- On 401 clear the cache and go to sign-in. On sign-out clear the cache, so that the next user never sees the previous one's data.
- Do not retry 4xx errors.
- Keep the previous page on screen while the next one loads.

## Components

```tsx
// features/change-ticket-status/TicketStatusSelect.tsx
interface TicketStatusSelectProps {
  ticket: Ticket;
}

export function TicketStatusSelect({ ticket }: TicketStatusSelectProps) {
  const { mutate: changeTicketStatus, isPending } = useChangeTicketStatus(ticket.id);

  return (
    <Select value={ticket.status} disabled={isPending} onValueChange={changeTicketStatus}>
      {/* the current status and ticket.allowedNextStatuses */}
    </Select>
  );
}
```

- Function components, named exports, one main component per `PascalCase.tsx` file. Hooks are `useSomething.ts`.
- Logic that hides the markup moves to a hook next to the component.
- Pages read route params and combine features and entities. They hold no other logic.
- Do not use `useEffect` to copy or calculate state; calculate during render.
- Do not add `useMemo` or `useCallback` without a measured reason.

## Permissions
Show an action only when `ticket.permissions` allows it, and offer only `ticket.allowedNextStatuses`. Never compare roles to decide what may be done with a ticket. The role is used only for routes and navigation such as Team.

## Forms
- React Hook Form with the schema from `@support-desk/shared`. One `TicketForm` serves create and edit.
- Put server `details` next to the matching fields.
- Disable submit while sending, and warn before leaving with unsaved changes.

## URL state
Filters, search, sorting, page and view live in the search params, parsed with a Zod schema so that a broken link falls back to defaults. Changing a filter returns to page 1. Search waits about 300 ms after typing.

## Board
- One infinite query per column. Move the card at once, and return it if the request fails.
- While dragging, only allowed columns look and act like targets.
- Dragging works from the keyboard, and the same change is possible without dragging.
