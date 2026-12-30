import { useMatches } from 'react-router';
import { SidebarTrigger } from '@/shared/ui/sidebar';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

function usePageTitle(): string {
  const deepestMatch = useMatches().at(-1);
  return (deepestMatch?.handle as { title?: string } | undefined)?.title ?? '';
}

export function TopBar() {
  const pageTitle = usePageTitle();

  return (
    <header className="flex h-12 items-center gap-2 border-b px-4">
      <SidebarTrigger />
      <h1 className="truncate text-xl font-semibold">{pageTitle}</h1>
      <div className="ml-auto flex items-center gap-1">
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
