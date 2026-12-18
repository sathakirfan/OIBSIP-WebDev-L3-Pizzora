export const prefersReducedMotion = () => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Scrolls the window to the top, honoring prefers-reduced-motion.
 */
export const scrollToTop = (behavior = 'auto') => {
  if (typeof window === 'undefined') return;

  const resolvedBehavior =
    behavior === 'smooth' && !prefersReducedMotion() ? 'smooth' : 'auto';

  try {
    window.scrollTo({ top: 0, left: 0, behavior: resolvedBehavior });
  } catch {
    window.scrollTo(0, 0);
  }

  if (resolvedBehavior === 'auto') {
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }
};

/**
 * Smoothly scrolls to a specific DOM element ID on the current page.
 */
export const scrollToSection = (sectionId) => {
  if (typeof document === 'undefined' || !sectionId) return false;

  const cleanId = sectionId.replace(/^#/, '');
  const element = document.getElementById(cleanId);
  if (!element) return false;

  const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
  if (typeof element.scrollIntoView === 'function') {
    element.scrollIntoView({ behavior, block: 'start' });
  }
  return true;
};
