import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateUserRequest, User, UserReference, UserRole } from '@support-desk/shared';
import { request } from './api.service';
import { statsKeys } from './stats.service';

export const userKeys = {
  all: ['users'] as const,
  list: (role: UserRole) => [...userKeys.all, 'list', role] as const,
  agentNames: () => [...userKeys.all, 'agent-names'] as const,
};

/** Names and ids of the support agents, which every signed-in user may read. */
export function useAgentNames() {
  return useQuery({
    queryKey: userKeys.agentNames(),
    queryFn: ({ signal }) => request<UserReference[]>({ url: '/users/agent-names', signal }),
  });
}

/** Admins only: the API refuses agents. */
export function useSupportAgents() {
  return useQuery({
    queryKey: userKeys.list('SUPPORT_AGENT'),
    queryFn: ({ signal }) =>
      request<User[]>({ url: '/users', params: { role: 'SUPPORT_AGENT' }, signal }),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newUser: CreateUserRequest) =>
      request<User>({ method: 'POST', url: '/users', data: newUser }),
    onSuccess: () =>
      Promise.all(
        [userKeys.all, statsKeys.agentWorkload()].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
