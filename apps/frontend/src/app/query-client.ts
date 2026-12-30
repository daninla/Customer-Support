import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { forgetSession } from '@/services/auth.service';
import { ApiError } from '@/shared/api/api-error';

const MAXIMUM_RETRIES = 2;

function isSessionExpired(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401 && error.code !== 'INVALID_CREDENTIALS';
}

/** A 4xx answer will not change on a second try. */
function shouldRetry(failureCount: number, error: unknown): boolean {
  const isClientError = error instanceof ApiError && error.status >= 400 && error.status < 500;
  return !isClientError && failureCount < MAXIMUM_RETRIES;
}

export function createQueryClient({ retryDelayInMilliseconds = 1000 } = {}) {
  const signOutIfSessionExpired = (error: unknown) => {
    if (isSessionExpired(error)) forgetSession(queryClient);
  };

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: signOutIfSessionExpired }),
    mutationCache: new MutationCache({ onError: signOutIfSessionExpired }),
    defaultOptions: {
      queries: { retry: shouldRetry, retryDelay: retryDelayInMilliseconds, staleTime: 30_000 },
    },
  });

  return queryClient;
}
