import { useQuery } from '@tanstack/react-query';
import type { User, UserRole } from '@support-desk/shared';
import { request } from './api.service';

export const userKeys = {
  all: ['users'] as const,
  list: (role: UserRole) => [...userKeys.all, 'list', role] as const,
};

/** Admins only: the API refuses agents. */
export function useSupportAgents() {
  return useQuery({
    queryKey: userKeys.list('SUPPORT_AGENT'),
    queryFn: ({ signal }) =>
      request<User[]>({ url: '/users', params: { role: 'SUPPORT_AGENT' }, signal }),
  });
}
