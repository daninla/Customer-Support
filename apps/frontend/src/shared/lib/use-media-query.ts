import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (notifyChange) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener('change', notifyChange);
      return () => mediaQueryList.removeEventListener('change', notifyChange);
    },
    () => window.matchMedia(query).matches,
  );
}
