import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useSite, whatsappLink } from '../context/SiteContext';
import Icon from './Icon';

const WhatsAppIcon = ({ size = 26 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
  </svg>
);

export { WhatsAppIcon };

/** Floating WhatsApp chat button (all store pages). */
export function WhatsAppFab() {
  const site = useSite();
  return (
    <a className="wa-fab" href={whatsappLink(site.whatsapp)} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp" title="Chat on WhatsApp">
      <WhatsAppIcon size={24} />
    </a>
  );
}

/** App-style bottom tab bar on phones. */
export function BottomNav() {
  const { count } = useCart();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const ref = useRef();

  useEffect(() => {
    // expose the bar height so floating buttons & sticky bars sit above it
    const el = ref.current;
    const set = () => document.documentElement.style.setProperty('--tabbar-h', el && getComputedStyle(el).display !== 'none' ? `${el.offsetHeight}px` : '0px');
    set();
    window.addEventListener('resize', set);
    return () => {
      window.removeEventListener('resize', set);
      document.documentElement.style.setProperty('--tabbar-h', '0px');
    };
  }, []);

  // the product page has its own sticky "Add to bag" bar in the same place
  const hidden = pathname.startsWith('/product/');
  return (
    <nav ref={ref} className={`tabbar ${hidden ? 'is-hidden' : ''}`} aria-label="Quick navigation">
      <NavLink to="/" end><Icon name="store" size={22} /><span>Home</span></NavLink>
      <NavLink to="/shop"><Icon name="grid" size={22} /><span>Shop</span></NavLink>
      <NavLink to="/book" className="tab-primary"><span className="tab-primary-dot"><Icon name="scissors" size={22} /></span><span>Book</span></NavLink>
      <NavLink to="/consult"><Icon name="sparkle" size={22} /><span>Consult</span></NavLink>
      <NavLink to={user ? '/account' : '/cart'} className="tab-bag">
        <Icon name={user ? 'user' : 'bag'} size={22} />
        {!user && count > 0 && <em>{count}</em>}
        <span>{user ? 'Account' : 'Bag'}</span>
      </NavLink>
    </nav>
  );
}

/** Desktop custom cursor: a ring that follows the pointer and grows over interactive elements. */
export function Cursor() {
  const ring = useRef();
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    document.documentElement.classList.add('has-cursor');
    let x = -100, y = -100, cx = x, cy = y, raf;
    const move = (e) => {
      x = e.clientX;
      y = e.clientY;
      const hot = e.target.closest?.('a, button, [role="button"], input, select, textarea, label, .pcard');
      ring.current?.classList.toggle('hot', Boolean(hot));
    };
    const loop = () => {
      cx += (x - cx) * 0.2;
      cy += (y - cy) * 0.2;
      if (ring.current) ring.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);
  return <div ref={ring} className="cursor-ring" aria-hidden="true" />;
}
