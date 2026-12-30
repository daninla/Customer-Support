import type { TicketPriority, TicketStatus, UserReference } from '@support-desk/shared';

/** The fields that a user writes and may edit later. */
export interface TicketDetails {
  title: string;
  description: string;
  priority: TicketPriority;
  customerName: string;
  customerEmail: string;
}

export interface Ticket extends TicketDetails {
  id: string;
  number: number;
  status: TicketStatus;
  assignee: UserReference | null;
  createdAt: Date;
  updatedAt: Date;
}

export type TicketListItem = Omit<Ticket, 'description'>;
