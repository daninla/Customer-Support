import type {
  CreateTicketRequest,
  TicketResponse,
  UpdateTicketRequest,
} from '@support-desk/shared';

const EDITABLE_FIELD_NAMES = [
  'title',
  'description',
  'priority',
  'customerName',
  'customerEmail',
] as const;

export function findChangedTicketFields(
  savedTicket: TicketResponse,
  editedTicket: CreateTicketRequest,
): UpdateTicketRequest {
  return Object.fromEntries(
    EDITABLE_FIELD_NAMES.filter(
      (fieldName) => editedTicket[fieldName] !== savedTicket[fieldName],
    ).map((fieldName) => [fieldName, editedTicket[fieldName]]),
  );
}
