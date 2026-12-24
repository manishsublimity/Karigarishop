import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { errMsg } from '../api/client';
import { useSite } from '../context/SiteContext';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PAGES } from '../lib/cms';
import { PageHead, Card, Tabs, Badge, HelpBox, Stat, Empty, SearchBox } from './kit';

// One screen with the search settings of every page, product and category, and what's missing.
const len = (s) => (s || '').trim().length;
function score(seo = {}) {
  const t = len(seo.title); const d = len(seo.description);
  const issues = [];
  if (!t) issues.push('No title'); else if (t > 65) issues.push('Title too long');
  if (!d) issues.push('No description'); else if (d < 70) issues.push('Description short'); else if (d > 170) issues.push('Description long');
  return issues;
}

const cut = (t, n) => (t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : t);
/** Auto-written Google text for a product / page that has none. */
export const autoProductSeo = (p, city) => ({
  title: cut(`${p.name}${p.subCategory ? ` | ${p.subCategory}` : ''} — Karigari ${city}`, 60),
  description: cut(`${p.name}${p.color ? ` in ${p.color.toLowerCase()}` : ''}${p.fabric ? ` ${p.fabric.toLowerCase()}` : ''} — ₹${Number(p.price).toLocaleString('en-IN')}. ${p.category}${p.subCategory ? ` ${p.subCategory.toLowerCase()}` : ''}, ready to wear or made to your measurements. Doorstep tailoring in ${city}.`, 158),
  keywords: [p.subCategory, `${p.subCategory || p.category} ${city}`, `buy ${(p.subCategory || p.category).toLowerCase()} online`, p.fabric && `${p.fabric.toLowerCase()} ${(p.subCategory || '').toLowerCase()}`].filter(Boolean).join(', '),
});

/** Keyword ideas built from your own categories, types and city. */
function ideasFor(cats, city) {
  const tops = cats.filter((c) => !c.parentName).map((c) => c.name);
  const types = cats.filter((c) => c.parentName).map((c) => c.name);
  const lc = (x) => x.toLowerCase();
  return [
    { group: 'Doorstep tailoring', items: [`tailor in ${city}`, `tailor at home ${city}`, `doorstep tailoring ${city}`, `ladies tailor near me`, `blouse stitching ${city}`, `alteration service ${city}`, `custom stitching near me`] },
    { group: 'What you sell', items: types.slice(0, 18).flatMap((t) => [`${lc(t)} in ${city}`, `buy ${lc(t)} online`]) },
    { group: 'For whom', items: tops.flatMap((t) => [`${lc(t)} ethnic wear ${city}`, `${lc(t)} clothing store ${city}`]) },
    { group: 'Occasions', items: [`wedding outfits ${city}`, `sangeet outfit ideas`, `festive wear for women`, `sherwani for groom ${city}`, `bridal lehenga ${city}`, `party wear for kids`] },
    { group: 'Questions people ask (for FAQ & AI search)', items: [`how much does blouse stitching cost in ${city}`, `which tailor comes home in ${city}`, `how long does a lehenga take to stitch`, `how to measure for a custom suit`] },
  ];
}

export default function SeoOverview() {
  const site = useSite();
  const city = site.city || 'Jaipur';
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('pages');
  const [pages, setPages] = useState(null);
  const [products, setProducts] = useState(null);
  const [cats, setCats] = useState(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    api.get('/admin/content').then((r) => setPages(Object.fromEntries(r.data.map((d) => [d.key, d])))).catch(() => setPages({}));
    api.get('/admin/products', { params: { limit: 500 } }).then((r) => setProducts(r.data.products)).catch(() => setProducts([]));
    api.get('/admin/categories').then((r) => setCats(r.data.flatMap((c) => [c, ...c.children.map((x) => ({ ...x, parentName: c.name }))]))).catch(() => setCats([]));
  }, []);
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const ideas = useMemo(() => (cats ? ideasFor(cats, city) : []), [cats, city]);
  if (!pages || !products || !cats) return <Loader />;

  const fillMissing = async () => {
    setBusy('Writing…');
    let n = 0;
    try {
      for (const p of products.filter((x) => !len(x.seo?.title) && !len(x.seo?.description))) {
        const fd = new FormData();
        fd.append('seo', JSON.stringify(autoProductSeo(p, city)));
        // eslint-disable-next-line no-await-in-loop
        await api.put(`/products/${p._id}`, fd); n++;
        setBusy(`Products ${n}…`);
      }
      for (const [key, pg] of Object.entries(PAGES)) {
        if (len(pages[key]?.seo?.title)) continue;
        // eslint-disable-next-line no-await-in-loop
        await api.put(`/admin/content/${key}`, { seo: { title: cut(`${pg.label} — Karigari, ${city}`, 60), description: cut(pg.blurb || '', 158), keywords: '' } }); n++;
      }
      toast.success(`Done — Google text written for ${n} items`);
      window.location.reload();
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };

  const pageRows = Object.entries(PAGES).map(([key, p]) => ({ key, label: p.label, path: p.path, seo: pages[key]?.seo || {}, to: `/admin/pages/${key}#seo` }));
  const productRows = products.map((p) => ({ key: p._id, label: p.name, path: `/product/${p.slug}`, seo: p.seo || {}, to: `/admin/products/${p._id}/edit`, auto: true, active: p.isActive }));
  const catRows = cats.map((c) => ({ key: c._id, label: c.parentName ? `${c.parentName} › ${c.name}` : c.name, path: `/shop?category=${encodeURIComponent(c.parentName || c.name)}`, seo: c.seo || {}, to: '/admin/categories', auto: true }));
  const rows = { pages: pageRows, products: productRows, categories: catRows }[tab].filter((r) => !q || r.label.toLowerCase().includes(q.toLowerCase()));
  const custom = (list) => list.filter((r) => len(r.seo.title) || len(r.seo.description)).length;

  return (
    <div>
      <PageHead title="SEO overview" sub="The Google listing of every page, product and category in one place. Click “Edit” to change one." actions={<Link className="ab" to="/admin/settings/seo"><Icon name="settings" size={14} /> SEO & marketing settings</Link>} />
      <div className="stats">
        <Stat icon="file" tone="accent" label="Pages with custom search text" value={`${custom(pageRows)}/${pageRows.length}`} />
        <Stat icon="grid" tone="blue" label="Products with custom search text" value={`${custom(productRows)}/${productRows.length}`} sub="Others use the name & description automatically" />
        <Stat icon="layers" tone="violet" label="Categories with custom search text" value={`${custom(catRows)}/${catRows.length}`} />
        <Stat icon="globe" tone="green" label="Sitemap" value="Live" sub="/sitemap.xml lists every page & product" />
      </div>
      <div className="grid-2" style={{ marginBottom: 16 }}>
        <Card title="Quick fix" icon="zap" sub="Write Google text for everything that has none — you can still edit any of it later.">
          <p className="small muted" style={{ marginBottom: 10 }}>{productRows.filter((x) => !len(x.seo.title)).length} products and {pageRows.filter((x) => !len(x.seo.title)).length} pages have no custom Google text.</p>
          <button className="ab ab-primary" disabled={busy} onClick={fillMissing}><Icon name="zap" size={14} /> {busy || 'Fill missing automatically'}</button>
        </Card>
        <Card title="Keyword ideas" icon="sparkle" sub={`What people in ${city} search for — use them in titles, descriptions, product names and FAQs.`}>
          <div className="ideas">
            {ideas.map((g) => (
              <div key={g.group}>
                <span className="fld-label">{g.group}</span>
                <div className="chips2">{g.items.slice(0, 10).map((k) => <button key={k} type="button" className="chip2" title="Copy" onClick={() => { navigator.clipboard?.writeText(k); toast.success(`Copied “${k}”`); }}>{k}</button>)}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <HelpBox>Products and categories without custom text still get a good listing — built from their name, category, price and description. Write custom text for your most important pages and best sellers.</HelpBox>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'pages', label: 'Pages', count: pageRows.length }, { key: 'products', label: 'Products', count: productRows.length }, { key: 'categories', label: 'Categories', count: catRows.length }]} />
      <div className="toolbar2"><SearchBox value={q} onChange={setQ} placeholder="Find…" /></div>
      <Card pad={false}>
        {rows.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Name</th><th>Google title</th><th>Description</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const issues = score(r.seo);
                  const customised = len(r.seo.title) || len(r.seo.description);
                  return (
                    <tr key={r.key}>
                      <td><strong style={{ fontWeight: 600 }}>{r.label}</strong><div className="muted small">{r.path}</div></td>
                      <td style={{ maxWidth: 260 }}>{r.seo.title || <span className="muted">— automatic —</span>}</td>
                      <td style={{ maxWidth: 340 }}><span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{r.seo.description || <span className="muted">— automatic —</span>}</span></td>
                      <td>
                        {r.seo.noindex ? <Badge tone="red">Hidden from Google</Badge> : !customised ? <Badge tone="">{r.auto ? 'Automatic' : 'Default'}</Badge> : issues.length ? <Badge tone="amber">{issues[0]}</Badge> : <Badge tone="green">Good</Badge>}
                      </td>
                      <td className="act"><Link className="ab ab-sm" to={r.to}><Icon name="edit" size={13} /> Edit</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="globe" title="Nothing found" />}
      </Card>
    </div>
  );
}
