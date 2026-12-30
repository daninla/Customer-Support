import { useMediaQuery } from './use-media-query';

const MOBILE_BREAKPOINT_IN_PIXELS = 768;

export function useIsMobile(): boolean {
  return useMediaQuery(`(max-width: ${MOBILE_BREAKPOINT_IN_PIXELS - 1}px)`);
}
