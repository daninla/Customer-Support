---
name: ui-design
description: Use when designing or refining the visual system, theme tokens, layouts, tables, board, charts, forms and interaction states.
---

# UI design

Our own design: calm and dense, a working tool rather than a showcase. Thin borders instead of shadows, a lot of data on the screen, one amber accent. Do not copy existing products or their branding.

## Color

Define everything as shadcn/ui CSS variables in the theme stylesheet, for light and dark. Components use tokens only, never raw colors or Tailwind palette classes.

- **Neutrals** carry the interface: background, cards, borders and text from one slightly warm gray family (Tailwind `stone`).
- **Amber** means "act here": primary button, active navigation, focus ring. Use it sparingly.
  - Primary button: `amber-500` with `amber-950` text. White text on amber is not readable.
  - Amber text or thin icons on a light background: `amber-700` or darker.
- **Status** has its own tokens: Open blue, In Progress violet, Resolved green, Closed gray.
- **Priority** is recognised by icon shape first: Low and Medium are neutral, High is orange, Urgent is red.
- Do not use amber for a status, a priority or a warning; it would look like an action.
- Color is never the only signal: always add an icon or text.

## Type and spacing
- Geist, or the font approved in `docs/DECISIONS.md`. Base size 14 px; 13 px in tables; at least 12 px anywhere.
- Hierarchy through weight and color rather than size. Page titles are about 20 px.
- Tabular figures for numbers. Rows about 40 px high. Radius 6–8 px. Spacing in steps of 4 px.

## shadcn/ui first

| Need | Component |
|---|---|
| Navigation | `sidebar` |
| Status, priority, assignee | `select`, or `combobox` for long lists |
| Row actions | `dropdown-menu` |
| Delete | `alert-dialog`, naming the ticket and what disappears with it |
| Loading | `skeleton` shaped like the content |
| Result messages | `sonner` |
| Charts | `chart` |
| Comments and history on small screens | `tabs` |

Check the current component list before writing your own. Style through tokens and variants instead of editing every use.

## Pages
- **Layout:** collapsible sidebar with Dashboard, Tickets and Team (Admin only); a slim top bar with the page title, theme switch and user menu. On phones the sidebar becomes a sheet.
- **Dashboard:** a compact row of numbers, then the trend chart wide with the two distributions beside it, then recent activity. Each number opens the matching ticket list.
- **Tickets, table:** number, title with customer below, status, priority, assignee, updated. The title is a link. On phones rows become short cards.
- **Tickets, board:** four columns that scroll on their own, with a count in the header. Cards show number, title, priority and assignee.
- **Ticket page:** left, the description and comments with the comment form at the end; right, details and activity history. In Resolved the form is replaced by an explanation and a reopen button.
- **Forms:** one column, at most about 640 px wide, labels above fields.

## Charts
- Trend: two lines, created and resolved. Distributions: horizontal bars in the status and priority colors. No pie charts, 3D or decorative gradients.
- Always a tooltip and labels; add a legend for two or more series. Days without data show as zero.
- Check readability in both themes. Give a short text summary for screen readers.

## States
- **Empty:** distinguish "no tickets yet", which offers to create one, from "nothing matches", which offers to clear filters.
- **Error:** say what failed and offer to retry. Never show raw error text.
- **Copy:** plain English, sentence case, buttons named after the result: "Create ticket", not "Submit".

## Accessibility
Everything works from the keyboard with a visible focus. Icon buttons have labels. Text contrast is at least 4.5:1 in both themes. Respect reduced motion. Check at 375, 768 and 1440 px.
