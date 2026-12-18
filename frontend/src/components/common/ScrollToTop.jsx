import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToSection, scrollToTop } from '../../utils/scroll';

export function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    if (hash) {
      // Allow lazy routes or section mounts a frame to render before scrolling to hash target
      const foundImmediately = scrollToSection(hash);
      if (!foundImmediately) {
        const timer = setTimeout(() => {
          if (!scrollToSection(hash)) {
            scrollToTop('auto');
          }
        }, 80);
        return () => clearTimeout(timer);
      }
      return undefined;
    }

    scrollToTop('auto');
    return undefined;
  }, [pathname, search, hash]);

  return null;
}
