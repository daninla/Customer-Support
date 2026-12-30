import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CommentResponse, CreateCommentRequest } from '@support-desk/shared';
import { request } from './api.service';
import { refreshTicketAndRelatedData } from './ticket.service';

export const commentKeys = {
  all: ['comments'] as const,
  ofTicket: (ticketId: string) => [...commentKeys.all, 'ticket', ticketId] as const,
};

const commentsUrl = (ticketId: string) => `/tickets/${encodeURIComponent(ticketId)}/comments`;

export function useTicketComments(ticketId: string) {
  return useQuery({
    queryKey: commentKeys.ofTicket(ticketId),
    queryFn: ({ signal }) => request<CommentResponse[]>({ url: commentsUrl(ticketId), signal }),
  });
}

export function useAddComment(ticketId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newComment: CreateCommentRequest) =>
      request<CommentResponse>({ method: 'POST', url: commentsUrl(ticketId), data: newComment }),
    // A refusal usually means the ticket has moved on, so it is read again either way.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: commentKeys.ofTicket(ticketId) }),
        refreshTicketAndRelatedData(queryClient, ticketId),
      ]),
  });
}
