import { useEffect, useState } from 'react';
import { LogoMark } from './Logo';

const KEY = 'karigari_intro_seen';

/**
 * First-visit intro: the monogram draws itself while a counter runs to 100, then a curtain lifts.
 * Shown once per browser session; skipped for reduced-motion users.
 */
export default function Preloader() {
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem(KEY) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [count, setCount] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!show) return undefined;
    document.documentElement.classList.add('is-loading');
    const start = performance.now();
    const DURATION = 1500;
    let raf;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / DURATION);
      setCount(Math.round((1 - (1 - p) ** 3) * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setLeaving(true);
        setTimeout(() => {
          setShow(false);
          document.documentElement.classList.remove('is-loading');
          try { sessionStorage.setItem(KEY, '1'); } catch { /* private mode */ }
        }, 900);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('is-loading');
    };
  }, [show]);

  if (!show) return null;
  return (
    <div className={`preloader ${leaving ? 'leave' : ''}`} aria-hidden="true">
      <div className="preloader-inner">
        <LogoMark size={88} draw />
        <div className="preloader-word">
          {'KARIGARI'.split('').map((ch, i) => <span key={i} style={{ '--i': i }}>{ch}</span>)}
        </div>
        <span className="preloader-tag">Doorstep tailoring · Jaipur</span>
      </div>
      <span className="preloader-count">{String(count).padStart(3, '0')}</span>
      <span className="preloader-bar"><span style={{ transform: `scaleX(${count / 100})` }} /></span>
    </div>
  );
}
