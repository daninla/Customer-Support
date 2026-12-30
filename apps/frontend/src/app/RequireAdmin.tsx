import { Navigate, Outlet } from 'react-router';
import { useCurrentUser } from '@/services/auth.service';

/** Keeps agents out of admin pages before those pages ask for anything. */
export function RequireAdmin() {
  const { data: currentUser } = useCurrentUser();

  return currentUser?.role === 'ADMIN' ? <Outlet /> : <Navigate to="/" replace />;
}
