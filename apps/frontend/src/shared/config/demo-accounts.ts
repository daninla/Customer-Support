import type { UserRole } from '@support-desk/shared';

// Demo only. These credentials are public on purpose (P12).
// Copy of apps/backend/prisma/seed/demo-accounts.ts (A31): keep the two in step.

export const DEMO_ADMIN_PASSWORD = 'DemoAdmin123!';
export const DEMO_AGENT_PASSWORD = 'DemoAgent123!';

export interface DemoAccount {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

function demoAgent(name: string, email: string): DemoAccount {
  return { name, email, password: DEMO_AGENT_PASSWORD, role: 'SUPPORT_AGENT' };
}

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  {
    name: 'Iryna Shevchenko',
    email: 'admin@support-desk.example',
    password: DEMO_ADMIN_PASSWORD,
    role: 'ADMIN',
  },
  demoAgent('Maksym Bondar', 'maksym@support-desk.example'),
  demoAgent('Sofia Melnyk', 'sofia@support-desk.example'),
  demoAgent('Andrii Tkachenko', 'andrii@support-desk.example'),
  demoAgent('Daria Kravets', 'daria@support-desk.example'),
];
