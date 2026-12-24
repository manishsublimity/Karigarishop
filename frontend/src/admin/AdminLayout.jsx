import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import Icon from '../components/Icon';
import Loader from '../components/Loader';
import { LogoMark } from '../components/Logo';
import './admin.css';
import AdminErrorBoundary from './ErrorBoundary';
import { useAdminTheme } from './theme';

export const ROLE_LABEL = {
  admin: 'Owner / Admin', manager: 'Manager', designer: 'Designer', tailor: 'Tailor / Karigar', measurer: 'Measurement & pickup', delivery: 'Delivery', user: 'Customer',
};

// who: owner = admin only · boss = admin + manager · staff = everyone in the team
const NAV = [
  // single links sit on their own, groups open and close
  { key: 'dashboard', single: true, who: 'boss', links: [{ to: '/admin', label: 'Dashboard', icon: 'chart', exact: true }] },
  { key: 'tasks', single: true, who: 'staff', links: [{ to: '/admin/my-work', label: 'My tasks', icon: 'scissors' }] },
  { key: 'sales', label: 'Sales', icon: 'receipt', who: 'boss', links: [
    { to: '/admin/orders', label: 'Orders', icon: 'receipt', count: 'openOrders', not: 'tab=returns' },
    { to: '/admin/orders?tab=returns', label: 'Returns & exchanges', icon: 'return', count: 'returns', match: 'tab=returns' },
    { to: '/admin/customers', label: 'Customers', icon: 'users' },
    { to: '/admin/reviews', label: 'Reviews', icon: 'star', count: 'pendingReviews' },
    { to: '/admin/messages', label: 'Inbox', icon: 'inbox', count: 'unreadMessages' },
  ] },
  { key: 'catalogue', label: 'Catalogue', icon: 'grid', who: 'boss', links: [
    { to: '/admin/products', label: 'All products', icon: 'grid', exact: true },
    { to: '/admin/products/new', label: 'Add product', icon: 'plus', exact: true },
    { to: '/admin/categories', label: 'Categories', icon: 'layers' },
    { to: '/admin/colours', label: 'Colours', icon: 'palette' },
    { to: '/admin/fabrics', label: 'Fabrics', icon: 'list' },
    { to: '/admin/stock', label: 'Inventory & sizes', icon: 'box', count: 'lowStock' },
  ] },
  { key: 'tailoring', label: 'Tailoring service', icon: 'scissors', who: 'boss', links: [
    { to: '/admin/bookings', label: 'Bookings', icon: 'calendar', count: 'newBookings' },
    { to: '/admin/consultations', label: 'Consultations', icon: 'sparkle', count: 'newConsultations' },
    { to: '/admin/service-areas', label: 'Areas & time slots', icon: 'pin' },
  ] },
  { key: 'team', single: true, who: 'boss', links: [{ to: '/admin/team', label: 'Team & roles', icon: 'team' }] },
  { key: 'website', single: true, who: 'boss', links: [{ to: '/admin/pages', label: 'Website pages', icon: 'file' }] },
  { key: 'layout', label: 'Header & footer', icon: 'layout', who: 'boss', links: [
    { to: '/admin/navigation/header', label: 'Header & menu', icon: 'layout' },
    { to: '/admin/navigation/footer', label: 'Footer', icon: 'list' },
  ] },
  { key: 'testimonials', single: true, who: 'boss', links: [{ to: '/admin/testimonials', label: 'Testimonials', icon: 'quote' }] },
  { key: 'reels', single: true, who: 'boss', links: [{ to: '/admin/reels', label: 'Reels', icon: 'flame' }] },
  { key: 'media', single: true, who: 'boss', links: [{ to: '/admin/media', label: 'Media library', icon: 'image' }] },
  { key: 'seo', label: 'SEO', icon: 'globe', who: 'boss', links: [
    { to: '/admin/seo-overview', label: 'SEO overview & ideas', icon: 'eye' },
    { to: '/admin/settings/seo', label: 'SEO & marketing settings', icon: 'settings', who: 'owner' },
    { to: '/admin/redirects', label: 'Redirects', icon: 'return' },
    { to: '/admin/logs?module=SEO', label: 'SEO change log', icon: 'clock', match: 'module=SEO' },
  ] },
  { key: 'settings', label: 'Settings', icon: 'settings', who: 'boss', links: [
    { to: '/admin/settings/brand', label: 'Logo, name & contact', icon: 'image', who: 'owner' },
    { to: '/admin/appearance', label: 'Appearance & theme', icon: 'palette' },
    { to: '/admin/logs', label: 'Activity log', icon: 'clock', not: 'module=SEO' },
  ] },
];

const can = (who, role) => (who === 'owner' ? role === 'admin' : who === 'boss' ? ['admin', 'manager'].includes(role) : Boolean(role && role !== 'user'));
const norm = (p) => p.replace(/\/+$/, '') || '/';

/** Which link is the current page (handles /admin vs /admin/, and ?tab= links). */
function isActive(l, loc) {
  const [path, q] = l.to.split('?');
  const here = norm(loc.pathname);
  if (l.match) return here === path && loc.search.includes(l.match);
  if (l.not && loc.search.includes(l.not)) return false;
  if (l.exact) return here === path;
  return here === path || here.startsWith(`${path}/`) || (q && loc.search.includes(q));
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  const boss = ['admin', 'manager'].includes(user?.role);
  return (
    <div className="adm-user-wrap" ref={ref}>
      <button className="adm-user" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <span className="adm-avatar">{user?.name?.[0]?.toUpperCase()}</span>
        <span className="adm-user-txt"><strong>{user?.name}</strong><em>{ROLE_LABEL[user?.role] || user?.role}</em></span>
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className="adm-menu" role="menu" onClick={() => setOpen(false)}>
          <div className="adm-menu-head"><strong>{user?.name}</strong><span>{user?.email}</span></div>
          {boss && <Link role="menuitem" to="/admin"><Icon name="chart" size={15} /> Dashboard</Link>}
          <Link role="menuitem" to="/admin/my-work"><Icon name="scissors" size={15} /> My tasks</Link>
          {user?.role === 'admin' && <Link role="menuitem" to="/admin/settings/brand"><Icon name="image" size={15} /> Logo & brand</Link>}
          {user?.role === 'admin' && <Link role="menuitem" to="/admin/team"><Icon name="team" size={15} /> Team & roles</Link>}
          {boss && <Link role="menuitem" to="/admin/logs"><Icon name="clock" size={15} /> Activity log</Link>}
          <Link role="menuitem" to="/account"><Icon name="user" size={15} /> My account & password</Link>
          <a role="menuitem" href="/" target="_blank" rel="noreferrer"><Icon name="external" size={15} /> View website</a>
          <button role="menuitem" className="danger" onClick={onLogout}><Icon name="logout" size={15} /> Log out</button>
        </div>
      )}
    </div>
  );
}

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const site = useSite();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false); // mobile drawer
  const [slim, setSlim] = useState(() => { try { return localStorage.getItem('adm-slim') === '1'; } catch { return false; } });
  const [counts, setCounts] = useState({});
  const [q, setQ] = useState('');
  const role = user?.role;
  const boss = ['admin', 'manager'].includes(role);

  const groups = useMemo(() => NAV.filter((g) => can(g.who, role)).map((g) => ({ ...g, links: g.links.filter((l) => can(l.who || g.who, role)) }))
    .map((g) => ({ ...g, links: q ? g.links.filter((l) => l.label.toLowerCase().includes(q.toLowerCase())) : g.links })).filter((g) => g.links.length), [role, q]);
  const flat = groups.flatMap((g) => g.links);
  // exact match first; otherwise the closest parent page (e.g. a product's edit page → All products)
  const current = flat.find((l) => isActive(l, location))
    || flat.filter((l) => norm(location.pathname).startsWith(`${l.to.split('?')[0]}/`) && l.to !== '/admin').sort((a, b) => b.to.length - a.to.length)[0];
  const currentGroup = groups.find((g) => g.links.includes(current))?.key;

  // groups open/closed — the current page's group is always open
  const [openKey, setOpenKey] = useState(currentGroup || null);
  useEffect(() => { if (currentGroup) setOpenKey(currentGroup); }, [currentGroup]);
  useEffect(() => { try { localStorage.setItem('adm-slim', slim ? '1' : '0'); } catch { /* ignore */ } }, [slim]);

  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    if (!boss) return;
    api.get('/admin/counts').then((r) => setCounts(r.data)).catch(() => {});
  }, [boss, location.pathname]);

  // pages below a menu item (add / edit product, one website page…) get a Back button
  const here = norm(location.pathname);
  const base = current?.to.split('?')[0];
  const isProd = /\/admin\/products\/(new|[^/]+\/edit)$/.test(here);
  const sub = /\/products\/new$/.test(here) ? 'Add product' : isProd ? 'Edit product'
    : base && here !== norm(base) && here.startsWith(`${base}/`) ? 'Edit' : null;
  const parent = isProd ? { to: '/admin/products', label: 'Products' } : current;
  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate(parent?.to || '/admin'));

  const theme = useAdminTheme();
  const brand = site.brand || {};
  const logOut = () => { logout(); navigate('/'); };
  const toggleMenu = () => (window.innerWidth <= 960 ? setOpen(true) : setSlim((s) => !s));
  const tabs = boss
    ? [{ to: '/admin', label: 'Home', icon: 'chart', exact: true }, { to: '/admin/orders', label: 'Orders', icon: 'receipt', count: 'openOrders', not: 'tab=returns' }, { to: '/admin/products/new', label: 'Add', icon: 'plus', fab: true, exact: true }, { to: '/admin/products', label: 'Products', icon: 'grid', exact: true }, { to: '/admin/bookings', label: 'Bookings', icon: 'calendar', count: 'newBookings' }]
    : [{ to: '/admin/my-work', label: 'My tasks', icon: 'scissors' }];

  return (
    <div className={`adm ${slim ? 'is-slim' : ''}`} data-mode={theme.dark ? 'dark' : 'light'} data-accent={theme.accent}>
      <aside className={`adm-side ${open ? 'open' : ''}`} aria-label="Admin menu">
        <div className="adm-side-top">
          <Link to={boss ? '/admin' : '/admin/my-work'} className="adm-brand">
            {brand.logo?.url ? <img src={brand.logo.url} alt="" /> : <LogoMark size={30} />}
            <span><strong>{brand.name || 'Karigari'}</strong><small>Control panel</small></span>
          </Link>
          <button className="adm-side-close" onClick={() => setOpen(false)} aria-label="Close menu"><Icon name="close" size={18} /></button>
        </div>
        {boss && (
          <label className="adm-search">
            <Icon name="search" size={15} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search menu…" aria-label="Search the admin menu" />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Clear"><Icon name="close" size={13} /></button>}
          </label>
        )}
        <nav className="adm-nav">
          {groups.map((g) => {
            if (g.single) {
              const l = g.links[0];
              return (
                <NavLink key={g.key} to={l.to} end className={() => `adm-nav-single ${current === l ? 'active' : ''}`} title={l.label}>
                  <Icon name={l.icon} size={16} /> <span>{l.label}</span>
                </NavLink>
              );
            }
            const isOpen = Boolean(q) || openKey === g.key;
            const groupCount = g.links.reduce((a, l) => a + (l.count ? counts[l.count] || 0 : 0), 0);
            return (
              <div key={g.key} className={`adm-nav-group ${isOpen ? 'open' : ''}`}>
                <button type="button" className="adm-nav-label" onClick={() => setOpenKey(openKey === g.key ? null : g.key)} aria-expanded={Boolean(isOpen)} title={g.label}>
                  <Icon name={g.icon} size={16} /><span>{g.label}</span>
                  {!isOpen && groupCount > 0 && <span className="adm-count">{groupCount}</span>}
                  <Icon name="chevronDown" size={14} className="adm-caret" />
                </button>
                <div className="adm-nav-links">
                  {g.links.map((l) => (
                    <NavLink key={l.to} to={l.to} end className={() => (current === l ? 'active' : '')} title={l.label}>
                      <Icon name={l.icon} size={16} /> <span>{l.label}</span>
                      {l.count && counts[l.count] > 0 && <span className="adm-count">{counts[l.count]}</span>}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
        <div className="adm-side-foot">
          <a href="/" target="_blank" rel="noreferrer" className="adm-foot-btn web" title="View website"><Icon name="globe" size={16} /> <span>View website</span><Icon name="external" size={13} className="adm-foot-ext" /></a>
        </div>
      </aside>

      <div className="adm-main">
        <header className="adm-top">
          <button className="ab ab-ghost ab-icon adm-burger" aria-label={slim ? 'Show the menu' : 'Hide the menu'} title={slim ? 'Show the menu' : 'Hide the menu'} onClick={toggleMenu}><Icon name="menu" size={20} /></button>
          {sub && <button type="button" className="ab ab-sm adm-back" onClick={goBack} title="Go back"><Icon name="arrowLeft" size={15} /> <span>Back</span></button>}
          <div className="adm-crumbs">
            {sub ? <Link to={parent?.to || '/admin'}>{parent?.label || 'Admin'}</Link> : <span>{groups.find((g) => g.key === currentGroup && !g.single)?.label || 'Admin'}</span>}
            <Icon name="chevronRight" size={13} /><strong>{sub || current?.label || 'Dashboard'}</strong>
          </div>
          <div className="adm-top-right">
            {boss && <Link to="/admin/products/new" className="ab ab-sm adm-top-btn"><Icon name="plus" size={14} /> Product</Link>}
            {boss && <Link to="/admin/bookings" className="ab ab-sm ab-dark adm-top-btn"><Icon name="calendar" size={14} /> Bookings{counts.newBookings ? ` · ${counts.newBookings} new` : ''}</Link>}
            <UserMenu user={user} onLogout={logOut} />
          </div>
        </header>
        <main className="adm-content" key={location.pathname}>
          <Suspense fallback={<Loader />}>
            <AdminErrorBoundary resetKey={location.pathname}><Outlet /></AdminErrorBoundary>
          </Suspense>
        </main>
      </div>

      {/* phone: app-style tab bar */}
      <nav className="adm-tabbar" aria-label="Quick links">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end className={() => `${isActive(t, location) ? 'active' : ''} ${t.fab ? 'fab' : ''}`}>
            <span className="tb-ic"><Icon name={t.icon} size={t.fab ? 22 : 19} />{t.count && counts[t.count] > 0 && <i>{counts[t.count]}</i>}</span>
            {!t.fab && <span>{t.label}</span>}
          </NavLink>
        ))}
        <button onClick={() => setOpen(true)}><span className="tb-ic"><Icon name="menu" size={19} /></span><span>More</span></button>
      </nav>
      <div className={`adm-scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
    </div>
  );
}
