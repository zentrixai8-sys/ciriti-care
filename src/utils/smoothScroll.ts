import type Lenis from 'lenis';

// Shared Lenis instance so every scroll trigger uses the same smooth engine
// (native smooth scrollTo/scrollIntoView fights Lenis and causes stutter).
let lenisInstance: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenisInstance = instance;
}

/**
 * Scroll to an element or y-position. `immediate` jumps without animation (used for page
 * changes). Element targets already respect the section's CSS `scroll-margin-top` (which clears
 * the fixed navbar), so `offset` is only for extra fine-tuning. Works while Lenis is paused by a
 * modal (`force`), and re-measures the page first so a freshly rendered page isn't clamped to
 * the previous page's height.
 */
export function smoothScrollTo(
  target: HTMLElement | Element | number | null | undefined,
  offset = 0,
  immediate = false
) {
  if (target == null) return;
  if (lenisInstance) {
    lenisInstance.resize();
    lenisInstance.scrollTo(target as HTMLElement | number, {
      offset: typeof target === 'number' ? 0 : offset,
      duration: 1.2,
      immediate,
      force: true,
    });
    return;
  }
  const behavior: ScrollBehavior = immediate ? 'auto' : 'smooth';
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior });
  } else {
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const top = target.getBoundingClientRect().top + window.scrollY - margin + offset;
    window.scrollTo({ top, behavior });
  }
}
