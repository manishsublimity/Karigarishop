import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth (inertia) scrolling on desktop pointers, driven by GSAP's ticker so ScrollTrigger
 * animations stay in sync. Touch devices keep native scrolling (it already feels right and
 * is better for battery). Disabled for reduced-motion users.
 */
export function useSmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduce) return undefined;

    const lenis = new Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      // let panels with their own scroll (drawers, sheets, modals, menus) scroll natively under the wheel
      prevent: (node) => !!node.closest?.('.side-sheet, .modal, .mega, .search-overlay, .rw__items, [data-lenis-prevent]'),
    });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      window.__lenis = undefined;
    };
  }, []);

  // new page → recalculate trigger positions once layout settles
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, [pathname]);
}

export { gsap, ScrollTrigger };
