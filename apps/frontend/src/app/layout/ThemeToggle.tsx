import { MoonIcon, SunIcon } from 'lucide-react';
import { useActiveTheme, useThemeStore } from '@/shared/stores/theme.store';
import { Button } from '@/shared/ui/button';

export function ThemeToggle() {
  const activeTheme = useActiveTheme();
  const chooseTheme = useThemeStore((state) => state.chooseTheme);
  const otherTheme = activeTheme === 'dark' ? 'light' : 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Switch to ${otherTheme} theme`}
      onClick={() => chooseTheme(otherTheme)}
    >
      {activeTheme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
