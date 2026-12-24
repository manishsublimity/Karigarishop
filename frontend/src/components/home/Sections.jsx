import { forwardRef, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { inr } from '../../api/client';
import { useSite } from '../../context/SiteContext';
import { sized } from '../../lib/media';
import { shopLink } from '../../lib/useMenu';
import { useContent } from '../../lib/content';
import { fill } from '../../lib/cms';
import Icon from '../Icon';
import ProductRail from '../ProductRail';
import Rich, { Inline } from '../Rich';
import { Accordion, Modal } from '../ui';
import { homeFaqs } from '../../lib/seoData';
import { VideoPlayer } from '../service';

// Every section's words, pictures and links come from Admin → Website → Pages → Home page
// (lib/cms.js holds the defaults, so nothing changes until the owner edits it).
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isExternal = (u = '') => /^https?:\/\//.test(u);
/** Internal links use the router; outside links open in a new tab. */
export const SmartLink = forwardRef(function SmartLink({ to = '/', children, ...rest }, ref) {
  if (isExternal(to)) return <a ref={ref} href={to} target="_blank" rel="noreferrer" {...rest}>{children}</a>;
  return <Link ref={ref} to={to || '/'} {...rest}>{children}</Link>;
});
const T = ({ s }) => <>{s.title}{s.italic ? <> <em>{s.italic}</em></> : null}</>;

/** Section heading used across the home page — one consistent rhythm. */
export function Head({ eyebrow, title, sub, action, light = false, center = false }) {
  return (
    <div className={`hh reveal ${light ? 'light' : ''} ${center ? 'center' : ''} ${sub || action ? 'split' : ''}`}>
      <div className="hh-l">
        {eyebrow && <span className="hh-eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
      </div>
      {(sub || action) && (
        <div className="hh-r">
          {sub && <p>{sub}</p>}
          {action && <div className="hh-act">{action}</div>}
        </div>
      )}
    </div>
  );
}

/* =============================================================================
   0. Service strip — slim bar right under the hero: the tailoring side at a glance
============================================================================= */
export function ServiceStrip() {
  const site = useSite();
  const s = useContent('home').c.strip;
  if (s.show === false) return null;
  const v = { city: site.city };
  return (
    <section className="sstrip" aria-label="Tailoring services">
      <div className="container sstrip-in">
        <p className="sstrip-lead"><strong>{fill(s.title, v)}</strong><em>{fill(s.text, v)}</em></p>
        <SmartLink to={s.btn1?.url} className="sstrip-btn dark">
          <span className="ss-ic"><Icon name="scissors" size={18} /></span>
          <span><strong>{s.btn1?.title}</strong><em>{s.btn1?.sub}</em></span>
          <Icon name="arrowRight" size={18} />
        </SmartLink>
        <SmartLink to={s.btn2?.url} className="sstrip-btn">
          <span className="ss-ic"><Icon name="sparkle" size={18} /></span>
          <span><strong>{s.btn2?.title}</strong><em>{s.btn2?.sub}</em></span>
          <Icon name="arrowRight" size={18} />
        </SmartLink>
      </div>
      <div className="sstrip-tape" aria-hidden="true"><div className="tape-track">{Array.from({ length: 2 }, (_, r) => <span key={r}>{Array.from({ length: 80 }, (_, i) => <i key={i} data-n={i % 5 === 0 ? i : undefined} />)}</span>)}</div></div>
    </section>
  );
}

/* =============================================================================
   1. Shop by category — expanding "runway" panels
============================================================================= */
export function CategoryRunway({ menu }) {
  const [on, setOn] = useState(1);
  const s = useContent('home').c.categories;
  if (s.show === false) return null;
  let tiles;
  if (s.mode === 'manual' && s.picked?.length && menu?.length) {
    // the owner's own pick of categories / types / collections — picture, count and link come from the catalogue
    const styleOf = (n) => menu.flatMap((m) => m.styles).filter((x) => x.name === n);
    tiles = s.picked.slice(0, 7).map((p) => {
      if (p.kind === 'category') {
        const m = menu.find((x) => x.category === p.name);
        return m && { label: m.category, sub: `${m.count} pieces`, img: m.image, to: shopLink({ category: m.category }) };
      }
      if (p.kind === 'type') {
        const t = menu.find((x) => x.category === p.parent)?.subCategories.find((x) => x.name === p.name);
        return t && { label: t.name, sub: `${t.count} pieces · ${p.parent}`, img: t.image, to: shopLink({ category: p.parent, subCategory: t.name }) };
      }
      const st = styleOf(p.name);
      return st.length > 0 && { label: p.name, sub: `${st.reduce((a, x) => a + x.count, 0)} pieces · collection`, img: st[0].image, to: shopLink({ style: p.name }) };
    }).filter(Boolean);
  } else if (s.mode === 'manual' && s.items?.length) {
    tiles = s.items.filter((t) => t.label).slice(0, 7).map((t) => ({ label: t.label, sub: t.sub, img: t.image, to: t.url || '/shop' }));
  } else {
    if (!menu?.length) return null;
    // automatic: every main category (in the order set in Admin → Categories), with its own picture or a product photo
    tiles = menu.slice(0, 7).map((m) => ({
      label: m.category,
      sub: `${m.count} pieces${m.subCategories?.length ? ` · ${m.subCategories.slice(0, 2).map((x) => x.name.toLowerCase()).join(', ')}` : ''}`,
      img: m.image,
      to: shopLink({ category: m.category }),
    }));
    // fewer than 7 categories? fill up with collections (Indo-Western, Wedding…) so the runway stays full
    const styles = new Map();
    menu.forEach((m) => (m.styles || []).forEach((x) => { const cur = styles.get(x.name); styles.set(x.name, { name: x.name, count: (cur?.count || 0) + x.count, image: cur?.image || x.image }); }));
    [...styles.values()].sort((a, b) => b.count - a.count).forEach((x) => {
      if (tiles.length < 7 && !tiles.some((t) => t.label === x.name)) tiles.splice(Math.max(0, tiles.length - 1), 0, { label: x.name, sub: `${x.count} pieces · collection`, img: x.image, to: shopLink({ style: x.name }) });
    });
  }
  if (!tiles.length) return null;
  const active = Math.min(on, tiles.length - 1);

  return (
    <section className="hs container" aria-labelledby="cat-title">
      <Head eyebrow={s.eyebrow} title={<span id="cat-title"><T s={s} /></span>} action={s.link?.label && <SmartLink to={s.link.url} className="link-arrow">{s.link.label} <Icon name="arrowRight" size={16} /></SmartLink>} />
      <div className="cr" onMouseLeave={() => setOn(1)}>
        {tiles.map((t, i) => (
          // no "reveal" here: React rewrites className on hover, which would drop the reveal's "in" class and hide the panel
          <SmartLink key={t.label + i} to={t.to} className={`cr-panel ${active === i ? 'on' : ''}`} style={{ '--d': `${i * 60}ms` }} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)}>
            {t.img && <img src={sized(t.img, 700)} alt="" loading="lazy" />}
            <span className="cr-label"><strong>{t.label}</strong>{t.sub && <em>{t.sub}</em>}</span>
            <span className="cr-go" aria-hidden="true"><Icon name="arrowRight" size={18} /></span>
            <span className="cr-vert" aria-hidden="true">{t.label}</span>
          </SmartLink>
        ))}
      </div>
    </section>
  );
}

/* =============================================================================
   2. The drop — product tabs (labels, a category, or hand-picked products)
============================================================================= */
const TAB_ICON = { new: 'sparkle', popular: 'star', viral: 'flame', sale: 'tag', latest: 'clock', category: 'layers', picked: 'heart' };
const tabQuery = (t) => {
  if (t.source === 'picked') return { ids: (t.products || []).join(','), limit: 24 };
  if (t.source === 'category') return { category: t.category, limit: 12, sort: 'newest' };
  if (t.source === 'latest') return { limit: 12, sort: 'newest' };
  return { tag: t.source, limit: 12, sort: t.source === 'new' ? 'newest' : 'popular' };
};
const tabLink = (t) => (t.source === 'category' ? shopLink({ category: t.category }) : ['new', 'popular', 'viral', 'sale'].includes(t.source) ? shopLink({ tag: t.source }) : '/shop');

export function ProductTabs() {
  const s = useContent('home').c.drop;
  const tabs = (s.tabs || []).filter((t) => t.label);
  const [tab, setTab] = useState(0);
  const [data, setData] = useState({});
  const cur = tabs[Math.min(tab, tabs.length - 1)];
  const id = cur ? JSON.stringify(tabQuery(cur)) : '';
  useEffect(() => {
    if (!cur || data[id]) return;
    api.get('/products', { params: tabQuery(cur) })
      .then((r) => setData((d) => ({ ...d, [id]: r.data.products })))
      .catch(() => setData((d) => ({ ...d, [id]: [] })));
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (s.show === false || !cur) return null;

  return (
    <section className="hs container" aria-labelledby="drop-title">
      <Head
        eyebrow={s.eyebrow}
        title={<span id="drop-title"><T s={s} /></span>}
        action={<>
          {tabs.length > 1 && (
            <div className="ptabs" role="tablist" aria-label="Product collections">
              {tabs.map((t, i) => (
                <button key={t.label + i} role="tab" aria-selected={tab === i} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>
                  <Icon name={TAB_ICON[t.source] || 'tag'} size={15} /> {t.label}
                </button>
              ))}
            </div>
          )}
          <Link to={tabLink(cur)} className="link-arrow">View all <Icon name="arrowRight" size={16} /></Link>
        </>}
      />
      <div role="tabpanel" key={id} className="ptab-panel">
        {data[id] && !data[id].length ? <p className="muted">Nothing here yet — check back soon.</p> : <ProductRail products={data[id] || null} />}
      </div>
    </section>
  );
}

/* =============================================================================
   3. Viral on reels — vertical videos that play in view, each linked to the piece
============================================================================= */
function ReelCard({ r, onOpen }) {
  const ref = useRef();
  const poster = r.poster?.url || (r.product?.images?.[0]?.url && sized(r.product.images[0].url, 500));
  const canPlay = r.video?.kind === 'file';
  useEffect(() => {
    const v = ref.current;
    if (!v || reduceMotion()) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.6 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <article className="reel">
      <button className="reel-media" onClick={() => onOpen(r)} aria-label={`Play reel: ${r.title}`}>
        {canPlay ? <video ref={ref} src={r.video.url} poster={poster} muted loop playsInline preload="none" /> : poster ? <img src={poster} alt="" loading="lazy" /> : <span className="reel-blank" />}
        <span className="reel-top">
          {r.badge && <span className="reel-badge"><Icon name="flame" size={12} /> {r.badge}</span>}
        </span>
        <span className="reel-play"><Icon name="play" size={18} fill="currentColor" /></span>
        <span className="reel-meta"><strong>{r.title}</strong>{r.handle && <span>{r.handle}</span>}</span>
      </button>
      {r.product && (
        <Link to={`/product/${r.product.slug}`} className="reel-product">
          <img src={sized(r.product.images?.[0]?.url, 120)} alt="" />
          <span><strong>{r.product.name}</strong><em>{inr(r.product.price)}</em></span>
          <span className="reel-shop">Shop</span>
        </Link>
      )}
    </article>
  );
}

export function Reels() {
  const s = useContent('home').c.reels;
  const [all, setAll] = useState(null);
  const [open, setOpen] = useState(null);
  const [tag, setTag] = useState('');
  const track = useRef();
  useEffect(() => {
    api.get('/reels', { params: { limit: s.limit || 24, ...(s.tag && { tag: s.tag }) } }).then((r) => setAll(r.data)).catch(() => setAll([]));
  }, [s.tag, s.limit]);
  if (s.show === false || !all?.length) return null;
  // filter chips from the reels' tags (celebrity, occasion…), unless the section shows one tag only
  const tags = s.showTags === false || s.tag ? [] : [...new Set(all.flatMap((r) => r.tags || []))];
  const list = tag ? all.filter((r) => (r.tags || []).includes(tag)) : all;
  const scroll = (d) => track.current?.scrollBy({ left: d * track.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="hs reels-sec" aria-labelledby="reels-title">
      <div className="container">
        <Head
          eyebrow={s.eyebrow}
          title={<span id="reels-title"><T s={s} /></span>}
          sub={s.sub}
          action={<div className="row gap-sm"><button className="icon-btn bordered" onClick={() => scroll(-1)} aria-label="Previous reels"><Icon name="arrowLeft" size={18} /></button><button className="icon-btn bordered" onClick={() => scroll(1)} aria-label="Next reels"><Icon name="arrowRight" size={18} /></button></div>}
        />
      </div>
      {tags.length > 0 && (
        <div className="container">
          <div className="ptabs reel-tags" role="tablist" aria-label="Filter reels">
            <button role="tab" aria-selected={!tag} className={!tag ? 'on' : ''} onClick={() => setTag('')}>All</button>
            {tags.map((t) => <button key={t} role="tab" aria-selected={tag === t} className={tag === t ? 'on' : ''} onClick={() => setTag(t)}>#{t}</button>)}
          </div>
        </div>
      )}
      <div className="reels" ref={track} key={tag}>
        {list.map((r) => <ReelCard key={r._id} r={r} onOpen={setOpen} />)}
      </div>
      <Modal open={Boolean(open)} onClose={() => setOpen(null)} title={open?.title || ''}>
        {open && (
          <div className="reel-modal">
            {open.video.kind === 'instagram' ? (
              <a className="btn btn-primary" href={open.video.url} target="_blank" rel="noreferrer"><Icon name="instagram" size={18} /> Watch on Instagram</a>
            ) : open.video.kind === 'youtube' ? <VideoPlayer video={open.video} /> : (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video className="reel-modal-video" src={open.video.url} controls autoPlay playsInline />
            )}
            {open.product && (
              <Link to={`/product/${open.product.slug}`} className="reel-product big" onClick={() => setOpen(null)}>
                <img src={sized(open.product.images?.[0]?.url, 160)} alt="" />
                <span><strong>{open.product.name}</strong><em>{inr(open.product.price)}</em></span>
                <span className="reel-shop">Shop the look</span>
              </Link>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}

/* =============================================================================
   4. Made to measure — two doors (Book a tailor / Consult a designer)
   A spotlight follows the cursor and reveals the photo under each door.
============================================================================= */
function Door({ d, n }) {
  const ref = useRef();
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <SmartLink ref={ref} to={d.url} className="door reveal" onPointerMove={move}>
      <span className="door-img" aria-hidden="true">{d.image && <img src={d.image} alt="" loading="lazy" />}</span>
      <span className="door-n">{String(n).padStart(2, '0')}</span>
      <span className="door-body">
        <strong className="door-title">{d.title}</strong>
        <span className="door-line">{d.line}</span>
        <span className="door-chips">{(d.chips || []).map((c) => <span key={c}>{c}</span>)}</span>
      </span>
      <span className="door-cta"><span>{d.cta}</span><span className="door-arrow"><Icon name="arrowRight" size={20} /></span></span>
    </SmartLink>
  );
}
export function Services() {
  const site = useSite();
  const s = useContent('home').c.services;
  if (s.show === false) return null;
  const doors = s.doors || [];
  return (
    <section className="hs services" aria-labelledby="svc-title">
      <div className="tape" aria-hidden="true">
        <div className="tape-track">{Array.from({ length: 2 }, (_, r) => <span key={r}>{Array.from({ length: 60 }, (_, i) => <i key={i} data-n={i % 5 === 0 ? i : undefined} />)}</span>)}</div>
      </div>
      <div className="container">
        <Head light eyebrow={fill(s.eyebrow, { city: site.city })} title={<span id="svc-title"><T s={s} /></span>} sub={fill(s.sub, { city: site.city })} />
        <div className="doors">
          {doors[0] && <Door d={doors[0]} n={1} />}
          {doors[1] && (
            <>
              <span className="doors-or" aria-hidden="true">
                <svg viewBox="0 0 100 100"><defs><path id="orc" d="M50 50m-38 0a38 38 0 1 1 76 0a38 38 0 1 1-76 0" /></defs><text><textPath href="#orc">MADE TO MEASURE · MADE TO MEASURE · </textPath></text></svg>
                <em>or</em>
              </span>
              <Door d={doors[1]} n={2} />
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* =============================================================================
   5. What we stitch — bento of photo tiles, per person
============================================================================= */
export function StitchBento() {
  const s = useContent('home').c.stitch;
  const groups = (s.groups || []).filter((g) => g.name && g.items?.length);
  const [who, setWho] = useState(0);
  if (s.show === false || !groups.length) return null;
  const g = groups[Math.min(who, groups.length - 1)];
  return (
    <section className="hs container" aria-labelledby="stitch-title">
      <Head
        eyebrow={s.eyebrow}
        title={<span id="stitch-title"><T s={s} /></span>}
        action={groups.length > 1 && (
          <div className="seg" role="tablist" aria-label="Stitching for">
            {groups.map((x, i) => <button key={x.name} role="tab" aria-selected={who === i} className={who === i ? 'active' : ''} onClick={() => setWho(i)}>{x.name}</button>)}
          </div>
        )}
      />
      {/* photo on top, caption underneath — nothing boxed on top of the picture */}
      <div className="sw" key={g.name}>
        {g.items.map((it, i) => (
          <SmartLink key={it.name + i} to={it.url || `/book?for=${g.name}&garment=${encodeURIComponent(it.name)}`} className="sw-card" style={{ '--i': i }}>
            <span className="sw-img">{it.image && <img src={it.image} alt="" loading="lazy" />}</span>
            <span className="sw-cap">
              <span><strong>{it.name}</strong>{it.note && <em>{it.note}</em>}</span>
              <span className="sw-go" aria-hidden="true"><Icon name="arrowRight" size={16} /></span>
            </span>
          </SmartLink>
        ))}
        {s.alt?.title && (
          <SmartLink to={s.alt.url ? `${s.alt.url}${s.alt.url.includes('for=') ? '' : `${s.alt.url.includes('?') ? '&' : '?'}for=${g.name}`}` : '/book'} className="sw-alt" style={{ '--i': g.items.length }}>
            <span className="sw-alt-ic"><Icon name="needle" size={24} /></span>
            <span><strong>{s.alt.title}</strong><em>{s.alt.text}</em></span>
            <span className="btn btn-light btn-sm">{s.alt.cta} <Icon name="arrowRight" size={14} /></span>
          </SmartLink>
        )}
      </div>
    </section>
  );
}

/* =============================================================================
   6. How it works — photo steps on a thread, with a needle that runs along it
============================================================================= */
const STEP_ICONS = ['calendar', 'pin', 'scissors', 'truck', 'check', 'sparkle'];
export function HowItWorks() {
  const site = useSite();
  const s = useContent('home').c.how;
  if (s.show === false) return null;
  return (
    <section className="hs container how2" aria-labelledby="how-title">
      <Head eyebrow={s.eyebrow} title={<span id="how-title"><T s={s} /></span>} action={s.link?.label && <SmartLink to={s.link.url} className="link-arrow">{s.link.label} <Icon name="arrowRight" size={16} /></SmartLink>} />
      <div className="how2-thread reveal" aria-hidden="true"><span className="how2-needle"><Icon name="needle" size={18} /></span></div>
      <ol className="how2-steps">
        {(s.steps || []).map((st, i) => (
          <li key={st.title + i} className="how2-step reveal" style={{ '--d': `${i * 110}ms` }}>
            <span className="how2-photo">
              {st.image && <img src={st.image} alt="" loading="lazy" />}
              <span className="how2-n">{String(i + 1).padStart(2, '0')}</span>
              {st.where && <span className="how2-where"><Icon name={STEP_ICONS[i] || 'check'} size={13} /> {st.where}</span>}
            </span>
            <h3>{st.title}</h3>
            <p>{st.text}</p>
          </li>
        ))}
      </ol>
      {(s.ctaText || s.cta?.label) && (
        <div className="how2-cta reveal">
          <span><Inline text={fill(s.ctaText, { city: site.city })} /></span>
          {s.cta?.label && <SmartLink to={s.cta.url} className="btn btn-primary">{s.cta.label} <Icon name="arrowRight" size={16} /></SmartLink>}
        </div>
      )}
    </section>
  );
}

/* =============================================================================
   7. The craft — full-bleed studio video with promises
============================================================================= */
const CRAFT_ICONS = ['needle', 'measure', 'truck', 'shield'];
export function CraftBand() {
  const ref = useRef();
  const s = useContent('home').c.craft;
  useEffect(() => {
    const v = ref.current;
    if (!v || reduceMotion()) return undefined;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, [s.video]);
  if (s.show === false) return null;
  return (
    <section className="craft" aria-labelledby="craft-title">
      {s.video && <video ref={ref} key={s.video} className="craft-video" src={s.video} poster={s.poster || undefined} muted loop playsInline preload="none" aria-hidden="true" />}
      <div className="container craft-inner">
        <div className="reveal">
          <span className="hh-eyebrow light">{s.eyebrow}</span>
          <h2 id="craft-title"><T s={s} /></h2>
          <p>{s.text}</p>
          {s.btn?.label && <SmartLink to={s.btn.url} className="btn btn-light">{s.btn.label} <Icon name="arrowRight" size={16} /></SmartLink>}
        </div>
        <ul className="craft-points reveal" style={{ '--d': '120ms' }}>
          {(s.points || []).map((p, i) => <li key={p.title + i}><Icon name={CRAFT_ICONS[i] || 'check'} size={22} /><strong>{p.title}</strong><span>{p.text}</span></li>)}
        </ul>
      </div>
      {s.marquee?.length > 0 && (
        <div className="craft-marquee" aria-hidden="true">
          <div>{Array.from({ length: 2 }, (_, r) => <span key={r}>{s.marquee.map((w) => <span key={w}>{w} <i>✦</i> </span>)}</span>)}</div>
        </div>
      )}
    </section>
  );
}

/* =============================================================================
   Questions before a first booking — the answers come from Website → Pages → FAQs
============================================================================= */
export function HomeFaq() {
  const items = homeFaqs(useContent('faq').c);
  if (!items.length) return null;
  return (
    <section className="hs home-faq">
      <div className="container home-faq-in">
        <Head eyebrow="Good to know" title={<>Before you <em>book.</em></>} />
        <div className="faq-list">
          {items.map((i, n) => <Accordion key={i.q} title={i.q} defaultOpen={n === 0}><Rich text={i.a} /></Accordion>)}
        </div>
        <SmartLink to="/faq" className="btn btn-outline home-faq-all">All questions <Icon name="arrowRight" size={16} /></SmartLink>
      </div>
    </section>
  );
}
