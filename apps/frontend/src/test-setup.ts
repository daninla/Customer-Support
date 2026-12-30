import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { useSidebarStore } from './shared/stores/sidebar.store';
import { useThemeStore } from './shared/stores/theme.store';

// jsdom lacks these browser features, which the shadcn/ui components rely on.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal('ResizeObserver', ResizeObserverStub);
  vi.stubGlobal('matchMedia', (query: string) => {
    const maximumWidth = /max-width: (\d+)px/.exec(query)?.[1];
    return {
      media: query,
      matches: maximumWidth !== undefined && window.innerWidth <= Number(maximumWidth),
      addEventListener: () => {},
      removeEventListener: () => {},
    };
  });
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.releasePointerCapture = () => {};
  vi.stubGlobal('scrollTo', () => {});
  window.innerWidth = 1280;
});

afterEach(() => {
  cleanup();
  useThemeStore.setState({ chosenTheme: null });
  useSidebarStore.setState({ isSidebarOpen: true });
  localStorage.clear();
  document.documentElement.className = '';
  vi.unstubAllGlobals();
});
