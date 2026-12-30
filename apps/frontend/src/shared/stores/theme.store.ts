import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useMediaQuery } from '@/shared/lib/use-media-query';

export type Theme = 'light' | 'dark';

interface ThemeState {
  /** `null` until the user chooses: the theme then follows the operating system. */
  chosenTheme: Theme | null;
  chooseTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      chosenTheme: null,
      chooseTheme: (theme) => set({ chosenTheme: theme }),
    }),
    { name: 'support-desk-theme' },
  ),
);

export function useActiveTheme(): Theme {
  const chosenTheme = useThemeStore((state) => state.chosenTheme);
  const doesSystemPreferDark = useMediaQuery('(prefers-color-scheme: dark)');

  return chosenTheme ?? (doesSystemPreferDark ? 'dark' : 'light');
}
