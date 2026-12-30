import { LogOutIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useSignOut } from '@/services/auth.service';
import { describeFailure } from '@/shared/api/api-error';
import { DropdownMenuItem } from '@/shared/ui/dropdown-menu';

export function SignOutMenuItem() {
  const { mutateAsync: signOut } = useSignOut();

  // The menu closes at once, so the failure is reported as a toast.
  const signOutAndReportFailure = () =>
    signOut().catch((error: unknown) => toast.error(describeFailure(error)));

  return (
    <DropdownMenuItem onSelect={() => void signOutAndReportFailure()}>
      <LogOutIcon />
      Sign out
    </DropdownMenuItem>
  );
}
