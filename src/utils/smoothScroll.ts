import type Lenis from 'lenis';

// Shared Lenis instance so every scroll trigger uses the same smooth engine
// (native smooth scrollTo/scrollIntoView fights Lenis and causes stutter).
let lenisInstance: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenisInstance = instance;
  applyScrollLock();
}

/*
 * Page scroll lock shared by every modal and drawer.
 *
 * Each open overlay holds one lock and releases it on close, so nested overlays
 * (a brochure form inside a product modal) can't unlock the page early, and a
 * forgotten flag in one component can't leave the page frozen. Only Lenis (desktop)
 * or the <html> element (touch) is locked. <body> is never touched, because a stray
 * `body { overflow: hidden }` propagates to the viewport and strands the page.
 */
let scrollLocks = 0;

function applyScrollLock() {
  if (typeof document === 'undefined') return;
  const locked = scrollLocks > 0;
  if (lenisInstance) {
    if (locked) lenisInstance.stop();
    else lenisInstance.start();
    document.documentElement.style.overflow = '';
  } else {
    document.documentElement.style.overflow = locked ? 'hidden' : '';
  }
  document.body.style.overflow = '';
}

/** Freeze page scrolling behind an overlay. Call the returned function to release it (safe to call twice). */
export function lockScroll(): () => void {
  scrollLocks += 1;
  applyScrollLock();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    scrollLocks = Math.max(0, scrollLocks - 1);
    applyScrollLock();
  };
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
