import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useSite } from '../context/SiteContext';
import Icon from './Icon';
import { BrandMark } from './Logo';
import { useContent } from '../lib/content';
import { fill, orderMenu, linkKey } from '../lib/cms';
import SearchOverlay from './SearchOverlay';
import { STAFF_ROLES } from './Guards';
import { useHeroDark } from '../lib/heroTone';
import { useMenu, shopLink } from '../lib/useMenu';
import { sized } from '../lib/media';

const TAGS = [
  { tag: 'new', label: 'New arrivals', icon: 'sparkle' },
  { tag: 'viral', label: 'Viral right now', icon: 'play' },
  { tag: 'popular', label: 'Most popular', icon: 'star' },
  { tag: 'sale', label: 'On sale', icon: 'tag' },
];

/* ---------- Mega-menu panels ---------- */
/* Compact panels (≈ 260px tall): product types as chips, collections as a short list,
   and three small photo cards — quick to scan, never covers the page. */
function CategoryPanel({ m, onGo }) {
  return (
    <div className="mg">
      <div className="mg-main">
        <div className="mg-row">
          <span className="mg-label">Shop by product</span>
          <div className="mg-chips">
            <Link to={shopLink({ category: m.category })} className="mg-chip all" onClick={onGo}>All {m.category} <em>{m.count}</em></Link>
            {m.subCategories.slice(0, 11).map((s) => (
              <Link key={s.name} to={shopLink({ category: m.category, subCategory: s.name })} className="mg-chip" onClick={onGo}>{s.name} <em>{s.count}</em></Link>
            ))}
          </div>
        </div>
        <div className="mg-row">
          <span className="mg-label">Collections</span>
          <div className="mg-chips">
            {m.styles.map((s) => (
              <Link key={s.name} to={shopLink({ category: m.category, style: s.name })} className="mg-chip ghost" onClick={onGo}>{s.name}</Link>
            ))}
          </div>
        </div>
        <div className="mg-tags">
          {TAGS.slice(0, 3).map((t) => (
            <Link key={t.tag} to={shopLink({ category: m.category, tag: t.tag })} onClick={onGo}><Icon name={t.icon} size={14} /> {t.label}</Link>
          ))}
          <Link to="/book" className="mg-made" onClick={onGo}><Icon name="scissors" size={14} /> Get it made to measure</Link>
        </div>
      </div>
      <div className="mg-cards">
        {m.subCategories.slice(0, 3).map((s) => (
          <Link key={s.name} to={shopLink({ category: m.category, subCategory: s.name })} className="mg-card" onClick={onGo}>
            <img src={sized(s.image, 360)} alt="" />
            <span>{s.name}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ShopPanel({ menu, tags, onGo }) {
  return (
    <div className="mg shop">
      <div className="mg-cats">
        {menu.map((m) => (
          <div className="mg-cat" key={m.category}>
            <Link to={shopLink({ category: m.category })} className="mg-cat-head" onClick={onGo}>
              <img src={sized(m.image, 120)} alt="" />
              <span><strong>{m.category}</strong><em>{m.count} pieces</em></span>
            </Link>
            <div className="mg-cat-links">
              {m.subCategories.slice(0, 5).map((s) => (
                <Link key={s.name} to={shopLink({ category: m.category, subCategory: s.name })} onClick={onGo}>{s.name}</Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mg-trend">
        <span className="mg-label">Trending</span>
        {TAGS.map((t) => (
          <Link key={t.tag} to={shopLink({ tag: t.tag })} className="mg-trend-link" onClick={onGo}>
            <Icon name={t.icon} size={15} /> <span>{t.label}</span>{tags?.[t.tag] ? <em>{tags[t.tag]}</em> : null}
          </Link>
        ))}
        <Link to="/shop" className="mg-all" onClick={onGo}>Shop all {tags?.total || ''} pieces <Icon name="arrowRight" size={14} /></Link>
      </div>
    </div>
  );
}

export default function Header() {
  const { user, logout } = useAuth();
  const { count, openDrawer } = useCart();
  const wishlist = useWishlist();
  const site = useSite();
  const data = useMenu();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mega, setMega] = useState(null); // 'shop' | category name
  const [openCat, setOpenCat] = useState(null); // mobile accordion
  const closeT = useRef();
  const location = useLocation();
  const navigate = useNavigate();

  // Admin → Website → Header & footer
  const { c: hc } = useContent('header');
  const announcements = (hc.announcements || []).map((a) => fill(a, { city: site.city })).filter(Boolean);
  const extra = (hc.links || []).map((l, i) => ({ ...l, _k: linkKey(l, i) })).filter((l) => l.label);
  const ext = (u = '') => /^https?:\/\//.test(u);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); setMega(null); }, [location.pathname, location.search]);
  useEffect(() => { document.body.style.overflow = menuOpen ? 'hidden' : ''; }, [menuOpen]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setMega(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isStaff = user && user.role && user.role !== 'user';
  const homeDark = useHeroDark();
  const darkTop = !scrolled && !mega && (['/book', '/consult'].includes(location.pathname) || (location.pathname === '/' && homeDark));

  const menu = data?.menu || [];
  const cats = hc.showCategories === false ? [] : menu.filter((m) => m.category !== 'Accessories');
  const params = new URLSearchParams(location.search);
  const curCat = location.pathname === '/shop' ? params.get('category') : null;

  const navKeys = orderMenu([
    ...(hc.showHome !== false ? ['home'] : []), ...(hc.showShop !== false ? ['shop'] : []),
    ...cats.map((m) => `c:${m.category}`), ...extra.map((l) => l._k), ...(hc.showTrending !== false ? ['trending'] : []),
  ], hc.menuOrder);

  const open = (k) => { clearTimeout(closeT.current); setMega(k); };
  const close = () => { closeT.current = setTimeout(() => setMega(null), 160); };
  const go = () => setMega(null);
  const activeMenu = menu.find((m) => m.category === mega);
  const activeExtra = extra.find((l, i) => mega === `x${i}`);

  return (
    <>
      {announcements.length > 0 && <div className="announce shopify-section-group-header-group" role="region" aria-label="Highlights">
        <div className="announce-track">
          {[...announcements, ...announcements].map((a, i) => (
            <span key={i}><Icon name="sparkle" size={12} /> {a}</span>
          ))}
        </div>
      </div>}

      <header className={`header shopify-section-group-header-group ${scrolled ? 'is-scrolled' : ''} ${darkTop ? 'over-hero' : ''} ${mega ? 'mega-on' : ''}`} onMouseLeave={close}>
        <div className="container header-inner">
          <div className="header-left">
            <button className="icon-btn only-mobile" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Icon name="menu" size={22} />
            </button>
            <nav className="nav only-desktop" aria-label="Main">
              {navKeys.map((k) => {
                if (k === 'home') return <NavLink key={k} to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onMouseEnter={close}>{hc.homeLabel || 'Home'}</NavLink>;
                if (k === 'shop') {
                  return (
                    <button key={k} className={`nav-link nav-drop ${mega === 'shop' ? 'open' : ''} ${location.pathname === '/shop' && !curCat ? 'active' : ''}`} aria-expanded={mega === 'shop'} onMouseEnter={() => open('shop')} onFocus={() => open('shop')} onClick={() => navigate('/shop')}>
                      {hc.shopLabel || 'Shop'} <Icon name="chevronDown" size={14} />
                    </button>
                  );
                }
                if (k === 'trending') {
                  return (
                    <NavLink key={k} to="/shop?tag=viral" className={() => `nav-link nav-hot ${location.search.includes('tag=viral') ? 'active' : ''}`} onMouseEnter={close}>
                      <span className="hot-dot" /> {hc.trendingLabel || 'Trending'}
                    </NavLink>
                  );
                }
                if (k.startsWith('c:')) {
                  const m = cats.find((x) => `c:${x.category}` === k);
                  return (
                    <button key={k} className={`nav-link nav-drop ${mega === m.category ? 'open' : ''} ${curCat === m.category ? 'active' : ''}`} aria-expanded={mega === m.category} onMouseEnter={() => open(m.category)} onFocus={() => open(m.category)} onClick={() => navigate(shopLink({ category: m.category }))}>
                      {m.category} <Icon name="chevronDown" size={14} />
                    </button>
                  );
                }
                const i = extra.findIndex((x) => x._k === k);
                const l = extra[i];
                if (l.children?.some((c) => c.label)) {
                  return (
                    <button key={k} className={`nav-link nav-drop ${mega === `x${i}` ? 'open' : ''}`} aria-expanded={mega === `x${i}`} onMouseEnter={() => open(`x${i}`)} onFocus={() => open(`x${i}`)} onClick={() => (ext(l.url) ? window.open(l.url, '_blank') : l.url && navigate(l.url))}>
                      {l.label} <Icon name="chevronDown" size={14} />
                    </button>
                  );
                }
                return ext(l.url)
                  ? <a key={k} href={l.url} target="_blank" rel="noreferrer" className="nav-link" onMouseEnter={close}>{l.label}</a>
                  : <NavLink key={k} to={l.url || '/'} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} onMouseEnter={close}>{l.label}</NavLink>;
              })}
            </nav>
          </div>

          <Link to="/" className="brand" aria-label={`${site.brand?.name || 'Karigari'} home`}>
            <BrandMark size={36} logo={hc.logo} height={hc.logoHeight} />
          </Link>

          <div className="header-right">
            <button className="icon-btn" aria-label="Search" onClick={() => setSearchOpen(true)}><Icon name="search" /></button>
            <Link to={user ? '/account' : '/login'} className="icon-btn only-desktop" aria-label="Account"><Icon name="user" /></Link>
            <Link to="/wishlist" className="icon-btn only-desktop" aria-label="Wishlist">
              <Icon name="heart" />
              {wishlist.count > 0 && <span className="dot-count">{wishlist.count}</span>}
            </Link>
            <button className="icon-btn" aria-label="Open bag" onClick={openDrawer}>
              <Icon name="bag" />
              {count > 0 && <span className="dot-count dot-accent">{count}</span>}
            </button>
            {hc.cta?.label && (ext(hc.cta.url)
              ? <a href={hc.cta.url} target="_blank" rel="noreferrer" className="btn btn-sm header-cta only-desktop"><Icon name="scissors" size={15} /> {hc.cta.label}</a>
              : <Link to={hc.cta.url || '/book'} className="btn btn-sm header-cta only-desktop"><Icon name="scissors" size={15} /> {hc.cta.label}</Link>)}
          </div>
        </div>

        {/* Desktop mega-menu */}
        <div className={`mega ${mega ? 'open' : ''}`} onMouseEnter={() => clearTimeout(closeT.current)} aria-hidden={!mega}>
          <div className="container">
            {mega === 'shop' && <ShopPanel menu={menu} tags={data?.tags} onGo={go} />}
            {activeMenu && <CategoryPanel key={activeMenu.category} m={activeMenu} onGo={go} />}
            {activeExtra && (
              <div className="mg mg-links">
                <span className="mg-label">{activeExtra.label}</span>
                <div className="mg-chips">
                  {activeExtra.children.filter((c) => c.label).map((c, j) => (ext(c.url)
                    ? <a key={c.label + j} href={c.url} target="_blank" rel="noreferrer" className="mg-chip">{c.label}</a>
                    : <Link key={c.label + j} to={c.url || '/'} className="mg-chip" onClick={go}>{c.label}</Link>))}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>
      <div className={`mega-scrim ${mega ? 'show' : ''}`} onMouseEnter={() => setMega(null)} aria-hidden="true" />

      {/* Mobile menu */}
      <div className={`sheet-backdrop ${menuOpen ? 'show' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`side-sheet left ${menuOpen ? 'open' : ''}`} aria-hidden={!menuOpen}>
        <div className="sheet-head">
          <Link to="/" className="brand"><BrandMark size={32} /></Link>
          <button className="icon-btn" aria-label="Close menu" onClick={() => setMenuOpen(false)}><Icon name="close" /></button>
        </div>
        <div className="sheet-body">
          <div className="m-tags">
            {TAGS.slice(0, 3).map((t) => <Link key={t.tag} to={shopLink({ tag: t.tag })}><Icon name={t.icon} size={15} /> {t.label}</Link>)}
          </div>
          <nav className="mobile-nav">
            {/* same items and order as the desktop menu (Admin → Header & menu) */}
            {navKeys.map((k) => {
              if (k === 'home') return <NavLink key={k} to="/" end>{hc.homeLabel || 'Home'}</NavLink>;
              if (k === 'shop') return <NavLink key={k} to="/shop" end>{hc.shopLabel || 'Shop'} all</NavLink>;
              if (k === 'trending') return <NavLink key={k} to="/shop?tag=viral" className="m-hot"><span className="hot-dot" /> {hc.trendingLabel || 'Trending'}</NavLink>;
              if (k.startsWith('c:')) {
                const m = cats.find((x) => `c:${x.category}` === k);
                return (
                  <div key={k} className={`m-acc ${openCat === m.category ? 'open' : ''}`}>
                    <button onClick={() => setOpenCat(openCat === m.category ? null : m.category)} aria-expanded={openCat === m.category}>
                      {m.category} <Icon name="chevronDown" size={18} />
                    </button>
                    <div className="m-acc-body">
                      <Link to={shopLink({ category: m.category })}>All {m.category} <span>{m.count}</span></Link>
                      {m.subCategories.map((x) => <Link key={x.name} to={shopLink({ category: m.category, subCategory: x.name })}>{x.name} <span>{x.count}</span></Link>)}
                      <div className="m-acc-styles">
                        {m.styles.map((x) => <Link key={x.name} to={shopLink({ category: m.category, style: x.name })}>{x.name}</Link>)}
                      </div>
                    </div>
                  </div>
                );
              }
              const i = extra.findIndex((x) => x._k === k);
              const l = extra[i];
              if (l.children?.some((c) => c.label)) {
                return (
                  <div key={k} className={`m-acc ${openCat === `x${i}` ? 'open' : ''}`}>
                    <button onClick={() => setOpenCat(openCat === `x${i}` ? null : `x${i}`)} aria-expanded={openCat === `x${i}`}>{l.label} <Icon name="chevronDown" size={18} /></button>
                    <div className="m-acc-body">
                      {l.url && <Link to={l.url}>{l.label}</Link>}
                      {l.children.filter((c) => c.label).map((c, j) => (ext(c.url) ? <a key={j} href={c.url} target="_blank" rel="noreferrer">{c.label}</a> : <Link key={j} to={c.url || '/'}>{c.label}</Link>))}
                    </div>
                  </div>
                );
              }
              return ext(l.url) ? <a key={k} href={l.url} target="_blank" rel="noreferrer">{l.label}</a> : <NavLink key={k} to={l.url || '/'}>{l.label}</NavLink>;
            })}
          </nav>
          <div className="m-services">
            <Link to="/book"><Icon name="scissors" size={18} /> Book a tailor at home</Link>
            <Link to="/consult"><Icon name="sparkle" size={18} /> Consult a designer</Link>
            <Link to="/track"><Icon name="truck" size={18} /> Track my order</Link>
            <Link to="/about"><Icon name="info" size={18} /> Our story</Link>
          </div>
        </div>
        <div className="mobile-nav-foot">
          {user ? (
            <>
              <Link to="/account" className="btn btn-outline btn-block">My account</Link>
              {isStaff && <Link to="/admin" className="btn btn-ghost btn-block">{['admin', 'manager'].includes(user.role) ? 'Admin panel' : 'My tasks'}</Link>}
              <button className="btn btn-ghost btn-block" onClick={() => { logout(); navigate('/'); }}>Log out</button>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-block">Sign in / Register</Link>
          )}
          <a href={`tel:${site.phone.replace(/\s/g, '')}`} className="muted small row gap-sm"><Icon name="phone" size={16} /> {site.phone}</a>
        </div>
      </aside>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
