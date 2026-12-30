import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useCurrentUser } from '@/services/auth.service';
import { describeFailure } from '@/shared/api/api-error';
import { LoadFailedAlert } from '@/shared/ui/LoadFailedAlert';
import { Spinner } from '@/shared/ui/spinner';

export function RequireSignedInUser() {
  const { data: currentUser, error, refetch: checkSessionAgain } = useCurrentUser();
  const location = useLocation();
  const [lastSignedInUserId, setLastSignedInUserId] = useState<string>();

  if (currentUser && currentUser.id !== lastSignedInUserId) setLastSignedInUserId(currentUser.id);

  // Keyed by the user, so that nothing a page holds on screen or in state outlives a change of user.
  if (currentUser) return <Outlet key={currentUser.id} />;

  if (currentUser === null) {
    // The sign-in page returns here, but not if a different person signs in next.
    const returnState = {
      returnTo: `${location.pathname}${location.search}`,
      previousUserId: lastSignedInUserId,
    };
    return <Navigate to="/sign-in" replace state={returnState} />;
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      {error ? (
        <div className="w-full max-w-md">
          <LoadFailedAlert
            title="Could not check your session"
            description={describeFailure(error)}
            onRetry={() => void checkSessionAgain()}
          />
        </div>
      ) : (
        <Spinner className="size-6" />
      )}
    </main>
  );
}
