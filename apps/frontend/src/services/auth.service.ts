import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { CurrentUserResponse, LoginRequest } from '@support-desk/shared';
import { ApiError } from '@/shared/api/api-error';
import { request } from './api.service';

export const authKeys = {
  all: ['auth'] as const,
  currentUser: () => [...authKeys.all, 'current-user'] as const,
};

async function fetchSignedInUser(signal: AbortSignal): Promise<CurrentUserResponse | null> {
  try {
    return await request<CurrentUserResponse>({ url: '/auth/me', signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** `null` means nobody is signed in; `undefined` means it is not known yet. */
export function useCurrentUser() {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: authKeys.currentUser(),
    queryFn: async ({ signal }) => {
      const previousUser = queryClient.getQueryData<CurrentUserResponse | null>(
        authKeys.currentUser(),
      );
      const currentUser = await fetchSignedInUser(signal);
      // Somebody signed in or out in another tab, which shares the session cookie with this one.
      if (previousUser && previousUser.id !== currentUser?.id) {
        removeDataOfPreviousUser(queryClient);
      }
      return currentUser;
    },
    staleTime: Infinity,
    refetchOnWindowFocus: 'always',
  });
}

/** Drops everything the previous user loaded, so the next one never sees it. */
function removeDataOfPreviousUser(queryClient: QueryClient) {
  queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== authKeys.all[0] });
}

export function forgetSession(queryClient: QueryClient) {
  queryClient.setQueryData(authKeys.currentUser(), null);
  removeDataOfPreviousUser(queryClient);
}

export function useSignIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (credentials: LoginRequest) =>
      request<CurrentUserResponse>({ method: 'POST', url: '/auth/login', data: credentials }),
    onSuccess: (signedInUser) => {
      removeDataOfPreviousUser(queryClient);
      queryClient.setQueryData(authKeys.currentUser(), signedInUser);
    },
  });
}

export function useSignOut() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => request<void>({ method: 'POST', url: '/auth/logout' }),
    onSuccess: () => forgetSession(queryClient),
  });
}
