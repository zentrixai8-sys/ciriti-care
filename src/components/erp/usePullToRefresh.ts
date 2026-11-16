import { useEffect, useState, type RefObject } from 'react';

const THRESHOLD = 56;

export function usePullToRefresh(ref: RefObject<HTMLElement | null>, refresh: () => Promise<void>, pageKey: string) {
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let start: { x: number; y: number } | null = null;
    let pulled = 0, busy = false, disposed = false;
    const reset = () => { start = null; pulled = 0; if (!disposed) setDistance(0); };
    const onStart = (event: TouchEvent) => {
      reset();
      if (busy || event.touches.length !== 1 || element.scrollTop > 0 || !window.matchMedia('(max-width: 1023px)').matches) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target || target.closest('button, a, input, textarea, select, summary, dialog, [role="combobox"], [role="listbox"], [contenteditable="true"], [role="dialog"]')) return;
      // A dialog or independently scrolled list must handle its own gesture.
      for (let parent: Element | null = target; parent && parent !== element; parent = parent.parentElement) {
        if (getComputedStyle(parent).position === 'fixed' || parent.scrollTop > 0) return;
      }
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    };
    const onMove = (event: TouchEvent) => {
      if (!start || busy) return;
      if (event.touches.length !== 1 || element.scrollTop > 0) { reset(); return; }
      const dy = event.touches[0].clientY - start.y;
      const dx = event.touches[0].clientX - start.x;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) || dy < -8) { reset(); return; }
      if (dy <= 8 || Math.abs(dy) < Math.abs(dx)) return;
      if (!event.cancelable) { reset(); return; }
      event.preventDefault();
      pulled = Math.min(84, (dy - 8) * .45);
      setDistance(pulled);
    };
    const onEnd = () => {
      const shouldRefresh = pulled >= THRESHOLD && !busy;
      reset();
      if (!shouldRefresh) return;
      busy = true; setRefreshing(true);
      void refresh().catch(() => {}).finally(() => {
        busy = false;
        if (!disposed) setRefreshing(false);
      });
    };
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', reset);
    element.addEventListener('touchstart', onStart, { passive: true });
    element.addEventListener('touchmove', onMove, { passive: false });
    element.addEventListener('touchend', onEnd);
    element.addEventListener('touchcancel', reset);
    setDistance(0); setRefreshing(false);
    return () => {
      disposed = true;
      start = null; pulled = 0;
      window.removeEventListener('blur', reset);
      document.removeEventListener('visibilitychange', reset);
      element.removeEventListener('touchstart', onStart);
      element.removeEventListener('touchmove', onMove);
      element.removeEventListener('touchend', onEnd);
      element.removeEventListener('touchcancel', reset);
    };
  }, [ref, refresh, pageKey]);
  return { distance, refreshing, ready: distance >= THRESHOLD };
}
