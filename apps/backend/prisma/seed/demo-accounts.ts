import type { UserRole } from '@support-desk/shared';

// Demo only. These credentials are public on purpose: the sign-in page and the README show them.

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

const DEMO_AGENT_PASSWORD = 'DemoAgent123!';

function demoAgent(sequenceNumber: number, name: string, email: string): DemoAccount {
  return {
    id: `10000000-0000-4000-8000-00000000000${sequenceNumber}`,
    name,
    email,
    password: DEMO_AGENT_PASSWORD,
    role: 'SUPPORT_AGENT',
  };
}

export const DEMO_ADMIN: DemoAccount = {
  id: '10000000-0000-4000-8000-000000000001',
  name: 'Iryna Shevchenko',
  email: 'admin@support-desk.example',
  password: 'DemoAdmin123!',
  role: 'ADMIN',
};

export const DEMO_AGENTS = [
  demoAgent(2, 'Maksym Bondar', 'maksym@support-desk.example'),
  demoAgent(3, 'Sofia Melnyk', 'sofia@support-desk.example'),
  demoAgent(4, 'Andrii Tkachenko', 'andrii@support-desk.example'),
  demoAgent(5, 'Daria Kravets', 'daria@support-desk.example'),
] as const;

export const DEMO_ACCOUNTS: readonly DemoAccount[] = [DEMO_ADMIN, ...DEMO_AGENTS];
