import { Navigate, useLocation } from 'react-router';
import { z } from 'zod';
import { SignInPanel } from '@/features/sign-in/SignInPanel';
import { useCurrentUser } from '@/services/auth.service';

// Router state is whatever the browser history holds, so it is checked like any other input.
const returnStateSchema = z.object({
  returnTo: z.string().startsWith('/'),
  previousUserId: z.string().optional(),
});

export function SignInPage() {
  const { data: currentUser } = useCurrentUser();
  const location = useLocation();

  if (currentUser) {
    const returnState = returnStateSchema.safeParse(location.state).data;
    const isSamePersonAsBefore =
      !returnState?.previousUserId || returnState.previousUserId === currentUser.id;
    return <Navigate to={(isSamePersonAsBefore && returnState?.returnTo) || '/tickets'} replace />;
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-sm flex-col justify-center gap-6 p-4">
      <header>
        <h1 className="text-xl font-semibold">Sign in to Support Desk</h1>
        <p className="text-muted-foreground">Use your work email and password.</p>
      </header>
      <SignInPanel />
    </main>
  );
}
