import { useEffect } from 'react';

/** Gentle parallax: translates the element as it scrolls through the viewport. */
export function useParallax(ref, strength = 0.12) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.parentElement.getBoundingClientRect();
      const offset = (r.top + r.height / 2 - window.innerHeight / 2) * -strength;
      el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0) scale(1.12)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ref, strength]);
}

/**
 * Scroll-reveal for the whole store: any element with class "reveal" fades/slides in
 * the first time it enters the viewport. A MutationObserver picks up elements that
 * render later (after API data arrives), so pages just add className="reveal".
 * Optional stagger: style={{ '--d': '120ms' }}.
 */
export function useAutoReveal(rootSelector = 'main') {
  useEffect(() => {
    const root = document.querySelector(rootSelector);
    if (!root) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      const showAll = () => root.querySelectorAll('.reveal:not(.in)').forEach((el) => el.classList.add('in'));
      showAll();
      const mo = new MutationObserver(showAll);
      mo.observe(root, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    // A scroll check (not IntersectionObserver) so elements that were jumped past —
    // fast scroll, anchor links, restored scroll position — still get revealed.
    const pending = new Set();
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.92;
      pending.forEach((el) => {
        if (!el.isConnected) return pending.delete(el);
        if (el.getBoundingClientRect().top < limit) {
          el.classList.add('in');
          pending.delete(el);
        }
        return undefined;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };

    // The Set de-duplicates, so re-running this effect (StrictMode, remounts) is safe.
    const scan = () => {
      root.querySelectorAll('.reveal:not(.in)').forEach((el) => pending.add(el));
      schedule();
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [rootSelector]);
}
