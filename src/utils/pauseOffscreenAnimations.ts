// Pauses infinite CSS animations (pulses, pings, spins, glows…) while their element is off screen
// and resumes them as soon as it scrolls back into view. Browsers keep ticking these even when
// nobody can see them; on phones that kept the main thread busy and made scrolling stutter.

export function pauseOffscreenAnimations() {
  if (typeof IntersectionObserver === 'undefined' || typeof document.getAnimations !== 'function') return;

  const observed = new WeakSet<Element>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        (entry.target as HTMLElement).style.animationPlayState = entry.isIntersecting ? '' : 'paused';
      }
    },
    { rootMargin: '150px 0px' } // resume slightly before the element appears
  );

  const scan = () => {
    for (const anim of document.getAnimations()) {
      if (typeof CSSAnimation === 'undefined' || !(anim instanceof CSSAnimation)) continue;
      const effect = anim.effect as KeyframeEffect | null;
      const target = effect?.target;
      if (!target || observed.has(target) || effect.getTiming().iterations !== Infinity) continue;
      observed.add(target);
      io.observe(target);
    }
  };

  // Re-scan (debounced) whenever React adds content, e.g. page switches or lazy sections
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = window.setTimeout(scan, 400);
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
}
