import type { LoginRequest } from '@support-desk/shared';
import { USER_ROLE_LABELS } from '@/entities/user/user-role-labels';
import {
  DEMO_ACCOUNTS,
  DEMO_ADMIN_PASSWORD,
  DEMO_AGENT_PASSWORD,
} from '@/shared/config/demo-accounts';
import { Button } from '@/shared/ui/button';

interface DemoAccountListProps {
  isSigningIn: boolean;
  onChooseAccount: (credentials: LoginRequest) => void;
}

export function DemoAccountList({ isSigningIn, onChooseAccount }: DemoAccountListProps) {
  return (
    <section aria-labelledby="demo-accounts-heading" className="flex flex-col gap-2 border-t pt-4">
      <h2 id="demo-accounts-heading" className="font-medium">
        Demo accounts
      </h2>
      <p className="text-xs text-muted-foreground">
        For the demo only. Admin password: <code>{DEMO_ADMIN_PASSWORD}</code>. Agent password:{' '}
        <code>{DEMO_AGENT_PASSWORD}</code>.
      </p>
      <ul className="flex flex-col gap-1.5">
        {DEMO_ACCOUNTS.map(({ name, email, password, role }) => (
          <li key={email}>
            <Button
              variant="outline"
              className="h-auto w-full justify-between gap-3 py-1.5 text-left"
              disabled={isSigningIn}
              aria-label={`Sign in as ${name}, ${USER_ROLE_LABELS[role]}`}
              onClick={() => onChooseAccount({ email, password })}
            >
              <span className="min-w-0">
                <span className="block truncate">{name}</span>
                <span className="block truncate text-xs font-normal text-muted-foreground">
                  {email}
                </span>
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                {USER_ROLE_LABELS[role]}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
