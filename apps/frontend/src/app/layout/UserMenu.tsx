import { SignOutMenuItem } from '@/features/sign-out/SignOutMenuItem';
import { USER_ROLE_LABELS } from '@/entities/user/user-role-labels';
import { useCurrentUser } from '@/services/auth.service';
import { Avatar, AvatarFallback } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

export function UserMenu() {
  const { data: currentUser } = useCurrentUser();
  if (!currentUser) return null;

  const initials = currentUser.name
    .split(' ')
    .map((namePart) => namePart.charAt(0))
    .slice(0, 2)
    .join('');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Account menu of ${currentUser.name}`}>
          <Avatar size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <span className="block text-sm text-foreground">{currentUser.name}</span>
          <span className="block">{USER_ROLE_LABELS[currentUser.role]}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <SignOutMenuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
