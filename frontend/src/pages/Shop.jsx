import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import Pagination from '../components/Pagination';
import Icon from '../components/Icon';
import { Breadcrumbs, EmptyState } from '../components/ui';
import { pexels } from '../lib/garments';
import { swatch } from '../lib/colour';
import { useSeo, breadcrumbLd, itemListLd } from '../lib/seo';

const HEROES = {
  '': { title: 'The Collection', text: 'Ready-to-wear for men, women and kids — every piece can also be made to your measurements.', img: 9824794 },
  Women: { title: 'Women', text: 'Lehengas, sarees, kurtis, gowns, dresses and co-ords — ethnic, Indo-Western and Western.', img: 12791932 },
  Men: { title: 'Men', text: 'Sherwanis, kurtas, Jodhpuris, suits, blazers and shirts — tailored to sit right.', img: 37439727 },
  Kids: { title: 'Kids', text: 'Festive lehengas, kurta sets, little sherwanis and party wear.', img: 12100636 },
  Accessories: { title: 'Accessories', text: 'Juttis, mojaris and jewellery — the finishing touches.', img: 29761842 },
};
const TAG_HEROES = {
  new: { title: 'New arrivals', text: 'Fresh from the studio — the latest pieces across every wardrobe.' },
  viral: { title: 'Viral right now', text: 'The looks everyone is asking about — seen on reels this season.' },
  popular: { title: 'Most popular', text: 'Our bestsellers — loved, re-ordered and recommended.' },
  sale: { title: 'On sale', text: 'Craft at a better price — while sizes last.' },
};
const TAGS = [['new', 'New arrivals'], ['viral', 'Viral'], ['popular', 'Most popular'], ['sale', 'On sale']];

const PRICE_RANGES = [
  { label: 'Under ₹2,500', min: '', max: '2500' },
  { label: '₹2,500 – ₹5,000', min: '2500', max: '5000' },
  { label: '₹5,000 – ₹8,000', min: '5000', max: '8000' },
  { label: 'Above ₹8,000', min: '8000', max: '' },
];

function Filters({ meta, params, set, setMany, keyword, setKeyword }) {
  const category = params.get('category') || '';
  const minP = params.get('minPrice') || '';
  const maxP = params.get('maxPrice') || '';

  const [showAllColours, setShowAllColours] = useState(false);
  const [showAllSubs, setShowAllSubs] = useState(false);

  return (
    <div className="filters">
      <form onSubmit={(e) => { e.preventDefault(); set('keyword', keyword.trim()); }} className="filter-search">
        <Icon name="search" size={18} />
        <input placeholder="Search in collection" value={keyword} onChange={(e) => setKeyword(e.target.value)} aria-label="Search" />
      </form>

      <div className="filter-group">
        <h4>Category</h4>
        <div className="filter-list">
          {['', ...meta.categories].map((c) => (
            <button key={c || 'all'} className={category === c ? 'active' : ''} onClick={() => setMany({ category: c, subCategory: '' })}>
              {c || 'All'}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h4>Highlights</h4>
        <div className="chips">
          {TAGS.map(([t, l]) => (
            <button key={t} className={`chip ${params.get('tag') === t ? 'active' : ''}`} onClick={() => set('tag', params.get('tag') === t ? '' : t)}>{l}</button>
          ))}
        </div>
      </div>

      {meta.styles?.length > 0 && (
        <div className="filter-group">
          <h4>Collection</h4>
          <div className="chips">
            {meta.styles.map((s) => (
              <button key={s} className={`chip ${params.get('style') === s ? 'active' : ''}`} onClick={() => set('style', params.get('style') === s ? '' : s)}>{s}</button>
            ))}
          </div>
        </div>
      )}

      {meta.subCategories.length > 0 && (
        <div className="filter-group">
          <h4>Style</h4>
          <div className="chips">
            {(showAllSubs ? meta.subCategories : meta.subCategories.slice(0, 8)).map((s) => (
              <button key={s} className={`chip ${params.get('subCategory') === s ? 'active' : ''}`} onClick={() => set('subCategory', params.get('subCategory') === s ? '' : s)}>{s}</button>
            ))}
          </div>
          {meta.subCategories.length > 8 && <button className="link-btn small mt-xs" onClick={() => setShowAllSubs((v) => !v)}>{showAllSubs ? 'Show less' : `Show all ${meta.subCategories.length}`}</button>}
        </div>
      )}

      {meta.colors?.length > 0 && (
        <div className="filter-group">
          <h4>Colour</h4>
          <div className="swatches">
            {(showAllColours ? meta.colors : meta.colors.slice(0, 8)).map((c) => {
              const on = (params.get('color') || '').toLowerCase() === c.toLowerCase();
              return (
                <button key={c} className={`swatch-btn ${on ? 'active' : ''}`} onClick={() => set('color', on ? '' : c)} aria-pressed={on} title={c}>
                  <span className="pcard-swatch" style={{ background: swatch(c) || 'var(--line)' }} /> {c}
                </button>
              );
            })}
          </div>
          {meta.colors.length > 8 && <button className="link-btn small mt-xs" onClick={() => setShowAllColours((v) => !v)}>{showAllColours ? 'Show less' : `Show all ${meta.colors.length} colours`}</button>}
        </div>
      )}

      <div className="filter-group">
        <h4>Size <span className="muted small">(in stock)</span></h4>
        <div className="chips">
          {meta.sizes.map((s) => (
            <button key={s} className={`chip ${params.get('size') === s ? 'active' : ''}`} onClick={() => set('size', params.get('size') === s ? '' : s)}>{s}</button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <h4>Price</h4>
        <div className="filter-list">
          {PRICE_RANGES.map((r) => {
            const on = minP === r.min && maxP === r.max;
            return (
              <button key={r.label} className={on ? 'active' : ''} onClick={() => setMany(on ? { minPrice: '', maxPrice: '' } : { minPrice: r.min, maxPrice: r.max })}>
                <span className={`check ${on ? 'on' : ''}`}>{on && <Icon name="check" size={12} stroke={3} />}</span>
                {r.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [meta, setMeta] = useState({ categories: [], sizes: [], subCategories: [], colors: [], styles: [] });
  const [data, setData] = useState(null);
  const [keyword, setKeyword] = useState(params.get('keyword') || '');
  const [drawer, setDrawer] = useState(false);

  const categoryParam = params.get('category') || '';
  useEffect(() => {
    api.get('/products/meta', { params: { category: categoryParam || undefined } }).then((r) => setMeta(r.data)).catch(() => {});
  }, [categoryParam]);

  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setData(null);
    setLoadError(false);
    setKeyword(params.get('keyword') || '');
    api
      .get('/products', { params: { ...Object.fromEntries(params), limit: 12 } })
      .then((r) => setData(r.data))
      .catch(() => {
        // a failed request is not "no results" — show a retry instead of an empty state
        setLoadError(true);
        setData({ products: [], page: 1, pages: 1, total: 0 });
      });
  }, [params, reloadKey]);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
  }, [drawer]);

  const setMany = (obj) => {
    const next = new URLSearchParams(params);
    Object.entries(obj).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!('page' in obj)) next.delete('page');
    setParams(next);
  };
  const set = (k, v) => setMany({ [k]: v });

  const category = params.get('category') || '';
  const tag = params.get('tag') || '';
  const style = params.get('style') || '';
  const sub = params.get('subCategory') || '';
  const base = HEROES[category] || HEROES[''];
  const th = TAG_HEROES[tag];
  // e.g. "Wedding · Women", "New arrivals · Men", "Sherwani"
  const heroTitle = [th?.title || sub || style || (category ? base.title : ''), (th || sub || style) && category ? category : ''].filter(Boolean).join(' · ') || base.title;
  const hero = { ...base, title: heroTitle, text: th?.text || base.text };
  const pageTitle = [sub, style, th?.title, category].filter(Boolean).join(' · ') || 'Shop all';
  useSeo({
    title: `${pageTitle} — Karigari`,
    description: `${pageTitle}: ${hero.text} Shop online or get it made to measure in Jaipur.`,
    jsonLd: [
      breadcrumbLd([{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, ...(category ? [{ label: category, to: `/shop?category=${category}` }] : [])]),
      data?.products?.length ? itemListLd(data.products) : null,
    ],
  }, [data]);

  const active = [
    params.get('keyword') && { key: 'keyword', label: `“${params.get('keyword')}”` },
    params.get('tag') && { key: 'tag', label: (TAGS.find(([t]) => t === params.get('tag')) || [])[1] || params.get('tag') },
    params.get('style') && { key: 'style', label: params.get('style') },
    params.get('color') && { key: 'color', label: params.get('color') },
    params.get('subCategory') && { key: 'subCategory', label: params.get('subCategory') },
    params.get('size') && { key: 'size', label: `Size ${params.get('size')}` },
    (params.get('minPrice') || params.get('maxPrice')) && { key: 'price', label: `₹${params.get('minPrice') || 0} – ${params.get('maxPrice') ? `₹${params.get('maxPrice')}` : 'above'}` },
  ].filter(Boolean);

  const filterProps = { meta, params, set, setMany, keyword, setKeyword };

  return (
    <div className="shop">
      <section className="shop-hero">
        <img src={pexels(hero.img, 1600, 640)} alt="" />
        <div className="container shop-hero-copy">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Shop', to: category ? '/shop' : undefined }, ...(category ? [{ label: category }] : [])]} />
          <h1>{hero.title}</h1>
          <p>{hero.text}</p>
        </div>
      </section>

      <div className="container shop-layout">
        <aside className="shop-side only-desktop">
          <Filters {...filterProps} />
        </aside>

        <div className="shop-main">
          <div className="shop-toolbar">
            <button className="btn btn-outline btn-sm only-mobile" onClick={() => setDrawer(true)}>
              <Icon name="filter" size={16} /> Filters {active.length > 0 && <span className="count-pill">{active.length}</span>}
            </button>
            <span className="muted small only-desktop">{data ? `${data.total} ${data.total === 1 ? 'piece' : 'pieces'}` : 'Loading…'}</span>
            <label className="sort">
              <span className="muted small">Sort</span>
              <select value={params.get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)}>
                <option value="newest">Newest</option>
                <option value="popular">Bestselling</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            </label>
          </div>

          {active.length > 0 && (
            <div className="active-filters">
              {active.map((f) => (
                <button key={f.key} className="chip active removable" onClick={() => (f.key === 'price' ? setMany({ minPrice: '', maxPrice: '' }) : set(f.key, ''))}>
                  {f.label} <Icon name="close" size={14} />
                </button>
              ))}
              <button className="link-btn small" onClick={() => setParams(category ? { category } : {})}>Clear all</button>
            </div>
          )}

          {!data ? (
            <div className="pgrid pgrid-3">{Array.from({ length: 6 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
          ) : loadError ? (
            <EmptyState
              icon="alert"
              title="We couldn't load the collection"
              text="Please check your connection and try again."
              action={<button className="btn btn-primary" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>}
            />
          ) : data.products.length ? (
            <>
              <div className="pgrid pgrid-3">
                {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
              </div>
              <Pagination page={data.page} pages={data.pages} onChange={(p) => setMany({ page: String(p) })} />
            </>
          ) : (
            <EmptyState
              icon="search"
              title="Nothing matches — yet"
              text="Try removing a filter, or book a bespoke appointment and we'll make exactly what you're looking for."
              action={<button className="btn btn-primary" onClick={() => setParams({})}>Reset filters</button>}
            />
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      <div className={`sheet-backdrop ${drawer ? 'show' : ''}`} onClick={() => setDrawer(false)} />
      <aside className={`side-sheet bottom ${drawer ? 'open' : ''}`} aria-hidden={!drawer}>
        <div className="sheet-head">
          <h3>Filters</h3>
          <button className="icon-btn" aria-label="Close filters" onClick={() => setDrawer(false)}><Icon name="close" /></button>
        </div>
        <div className="sheet-body"><Filters {...filterProps} /></div>
        <div className="sheet-foot">
          <button className="btn btn-ghost" onClick={() => setParams({})}>Clear</button>
          <button className="btn btn-primary" onClick={() => setDrawer(false)}>Show {data?.total ?? ''} results</button>
        </div>
      </aside>
    </div>
  );
}
