import { useQuery } from '@tanstack/react-query';
import type { ActivityEntryResponse } from '@support-desk/shared';
import { request } from './api.service';

export const activityKeys = {
  all: ['activity'] as const,
  ofTicket: (ticketId: string) => [...activityKeys.all, 'ticket', ticketId] as const,
};

export function useTicketActivity(ticketId: string) {
  return useQuery({
    queryKey: activityKeys.ofTicket(ticketId),
    queryFn: ({ signal }) =>
      request<ActivityEntryResponse[]>({
        url: `/tickets/${encodeURIComponent(ticketId)}/activity`,
        signal,
      }),
  });
}
