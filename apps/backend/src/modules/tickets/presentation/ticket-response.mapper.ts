import type { TicketListItemResponse, TicketResponse } from '@support-desk/shared';
import type { CurrentUser } from '../../../common/domain/current-user.js';
import {
  canAssignTickets,
  canCommentOnTicket,
  canDeleteTickets,
  canEditTicket,
} from '../domain/ticket-permissions.js';
import { getAllowedNextStatuses } from '../domain/ticket-status-transitions.js';
import type { Ticket, TicketListItem } from '../domain/ticket.js';

export function toTicketResponse(ticket: Ticket, currentUser: CurrentUser): TicketResponse {
  return { ...toTicketListItemResponse(ticket, currentUser), description: ticket.description };
}

export function toTicketListItemResponse(
  ticket: TicketListItem,
  currentUser: CurrentUser,
): TicketListItemResponse {
  const canEdit = canEditTicket(ticket, currentUser);
  return {
    id: ticket.id,
    number: ticket.number,
    title: ticket.title,
    status: ticket.status,
    priority: ticket.priority,
    customerName: ticket.customerName,
    customerEmail: ticket.customerEmail,
    assignee: ticket.assignee,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
    allowedNextStatuses: canEdit
      ? [...getAllowedNextStatuses(ticket.status, currentUser.role)]
      : [],
    permissions: {
      canEdit,
      canAssign: canAssignTickets(currentUser),
      canDelete: canDeleteTickets(currentUser),
      canComment: canCommentOnTicket(ticket, currentUser),
    },
  };
}
