// The first HTML of every page. The site is a React app, and most AI crawlers (and link previews on
// WhatsApp / Facebook) don't run JavaScript — so the server fills in what they need: title, description,
// canonical, share image, schema.org data and the page's own text. React then takes over #root.
// It also gives real answers for addresses: 301 for moved pages, 404 for pages that don't exist.
import fs from 'node:fs';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Content from '../models/Content.js';
import Redirect from '../models/Redirect.js';
import Setting from '../models/Setting.js';
import Testimonial from '../models/Testimonial.js';
import { publicSettings } from '../controllers/siteController.js';
import { siteUrl, PAGE_PATHS } from './site.js';
import { ALL, merge, fill } from '../../frontend/src/lib/cms.js';
import { sized } from '../../frontend/src/lib/media.js';
import { PAGE_META, NOT_FOUND_META, CONSULT_FAQ, homeFaqs, isProfileUrl, makeLd, productMeta, shopMeta } from '../../frontend/src/lib/seoData.js';

const KEY_OF = Object.fromEntries(Object.entries(PAGE_PATHS).map(([k, p]) => [p, k]));
const PRIVATE = /^\/(cart|wishlist|checkout|login|register|account|orders|admin)(\/|$)/;
const PER_PAGE = 12; // same as the shop page

const esc = (s = '') => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const plain = (s = '') => String(s).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^\s*([-•]|\d+[.)])\s+/gm, '').replace(/\s+/g, ' ').trim();
const safeHref = (u) => (/^(\/(?!\/)|https?:\/\/|tel:|mailto:)/.test(u) ? u : '/');
const a = (href, text) => `<a href="${esc(safeHref(href))}">${esc(text)}</a>`;
const ul = (items) => (items.length ? `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
const inline = (s) => esc(s).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a href="${safeHref(u)}">${t}</a>`).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>');
/** The admin's light formatting (bold, links, lists) → HTML. */
const rich = (s = '') => String(s).split(/\n{2,}/).map((block) => {
  const lines = block.split('\n').filter((l) => l.trim());
  const isItem = (l) => /^\s*([-•]|\d+[.)])\s+/.test(l);
  if (lines.length && lines.every(isItem)) return ul(lines.map((l) => inline(l.replace(/^\s*([-•]|\d+[.)])\s+/, ''))));
  return lines.length ? `<p>${lines.map(inline).join('<br>')}</p>` : '';
}).join('');
const faqHtml = (items) => items.map((i) => `<h3>${esc(i.q)}</h3>${rich(i.a)}`).join('');
const productLine = (p) => `${a(`/product/${p.slug}`, p.name)} — ${inr(p.price)}${p.fabric ? `, ${esc(p.fabric)}` : ''}`;
const shopHref = (category, sub) => `/shop?category=${encodeURIComponent(category)}${sub ? `&subCategory=${encodeURIComponent(sub)}` : ''}`;

/* settings, page texts, categories and redirects change rarely: read them at most every 30 seconds */
let shared = { at: 0 };
async function loadShared() {
  if (Date.now() - shared.at < 30000) return shared;
  const [setting, contents, cats, redirects, used] = await Promise.all([
    Setting.get(), Content.find().lean(), Category.find({ active: true }).sort({ order: 1, name: 1 }).lean(), Redirect.find({ active: true }).lean(),
    Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: { c: '$category', s: '$subCategory' }, n: { $sum: 1 } } }]),
  ]);
  const byKey = Object.fromEntries(contents.map((c) => [c.key, c]));
  const count = (c, s) => used.filter((u) => u._id.c === c && (s === undefined || u._id.s === s)).reduce((n, u) => n + u.n, 0);
  const tree = cats.filter((c) => !c.parent && count(c.name)).map((t) => ({
    name: t.name, count: count(t.name), subs: cats.filter((c) => String(c.parent) === String(t._id) && count(t.name, c.name)).map((c) => ({ name: c.name, count: count(t.name, c.name) })),
  }));
  const text = (key) => merge(ALL[key]?.defaults || {}, byKey[key]?.data);
  const footer = text('footer');
  const socials = (Array.isArray(footer.socials) ? footer.socials.map((x) => x.url) : Object.values(footer.socials || {})).filter(isProfileUrl);
  shared = { at: Date.now(), site: publicSettings(setting), seoOf: (key) => byKey[key]?.seo || {}, text, tree, redirects, socials };
  return shared;
}

/* ------------------------------ page bodies ------------------------------ */
const servicesHtml = (home, site) => {
  const v = { city: site.city };
  return `<h2>${esc(fill(home.how.eyebrow, v))}</h2>${ul((home.how.steps || []).map((s) => `<strong>${esc(s.title)}</strong>: ${esc(s.text)}`))}<p>${inline(fill(home.how.ctaText || '', v))}</p>`;
};
const areasHtml = (site) => (site.areas?.length ? `<h2>Areas we visit in ${esc(site.city)}</h2>${ul(site.areas.map((x) => esc(`${x.area || site.city} (${x.pincode})`)))}` : '');
const contactHtml = (site) => `<p>Phone: ${a(`tel:${site.phone.replace(/[^\d+]/g, '')}`, site.phone)} · Email: ${a(`mailto:${site.email}`, site.email)} · City: ${esc(site.city)}</p>`;

const PAGES = {
  async home({ site, text, tree }) {
    const c = text('home');
    const latest = await Product.find({ isActive: true, isNewArrival: true }, 'name slug price fabric').sort({ createdAt: -1 }).limit(12).lean();
    const stitch = (c.stitch.groups || []).map((g) => `<h3>${esc(g.name)}</h3>${ul((g.items || []).map((i) => a(i.url || '/book', i.name)))}`).join('');
    return `<h1>${esc([c.hero.title, c.hero.italic].filter(Boolean).join(' '))}</h1><p>${esc(site.seo?.defaultDescription || PAGE_META['/'].description)}</p>
<h2>Shop by category</h2>${ul(tree.map((t) => `${a(shopHref(t.name), t.name)} (${t.count} pieces)`))}
<h2>New arrivals</h2>${ul(latest.map(productLine))}
${servicesHtml(c, site)}<h2>What we stitch</h2>${stitch}${areasHtml(site)}
<h2>Common questions</h2>${faqHtml(homeFaqs(text('faq')))}${contactHtml(site)}`;
  },
  async book({ site, text }) {
    const tailoring = (text('faq').groups || []).filter((g) => /tailoring/i.test(g.title)).flatMap((g) => g.items || []);
    return `<h1>A tailor at your door, in four steps.</h1><p>${esc(PAGE_META['/book'].description)}</p>${servicesHtml(text('home'), site)}${areasHtml(site)}<h2>Questions about doorstep tailoring</h2>${faqHtml(tailoring)}${contactHtml(site)}`;
  },
  async consult({ site }) { return `<h1>Consult a fashion designer</h1><p>${esc(PAGE_META['/consult'].description)}</p>${faqHtml(CONSULT_FAQ.map(([q, x]) => ({ q, a: x })))}${contactHtml(site)}`; },
  async track() { return `<h1>Track your booking</h1><p>${esc(PAGE_META['/track'].description)}</p>`; },
  async about({ site, text }) {
    const c = text('about'); const v = { city: site.city };
    return `<h1>${esc(`${c.hero.title} ${c.hero.italic || ''}`.trim())}</h1><p>${esc(fill(c.hero.text, v))}</p>
<h2>How a piece is made</h2>${ul((c.journey.steps || []).map((s) => `<strong>${esc(s.title)}</strong>: ${esc(fill(s.text, v))}`))}
<h2>What we stand for</h2>${ul((c.values.items || []).map((s) => `<strong>${esc(s.title)}</strong>: ${esc(fill(s.text, v))}`))}${contactHtml(site)}`;
  },
  async contact({ site, text }) { const c = text('contact'); return `<h1>${esc(c.top.title)}</h1><p>${esc(c.top.intro)}</p>${contactHtml(site)}${c.top.hours ? `<p>${esc(c.top.hours)}</p>` : ''}${c.map?.address ? `<p>${esc(c.map.address)}</p>` : ''}`; },
  async faq({ text }) { const c = text('faq'); return `<h1>${esc(c.top.title)}</h1><p>${esc(c.top.intro)}</p>${(c.groups || []).map((g) => `<h2>${esc(g.title)}</h2>${faqHtml(g.items || [])}`).join('')}`; },
  async testimonials() {
    const list = await Testimonial.find({ isSample: { $ne: true }, active: { $ne: false }, text: { $nin: [null, ''] } }).limit(30).lean();
    return `<h1>Customer stories</h1><p>${esc(PAGE_META['/testimonials'].description)}</p>${list.map((t) => `<blockquote><p>${esc(t.text)}</p><footer>${esc(t.name)}${t.location ? `, ${esc(t.location)}` : ''}</footer></blockquote>`).join('')}`;
  },
};
const policy = async ({ text }, key) => { const c = text(key); return `<h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p>${(c.sections || []).map((s) => `<h2>${esc(s.title)}</h2>${rich(s.body)}`).join('')}`; };

/** Work out what an address is: { status, meta, body, ld } or { redirect, status }. */
async function resolve(path, query, search, S, ld) {
  const hit = S.redirects.find((r) => r.from === path || r.from === path + search);
  if (hit && hit.to !== path + search) { Redirect.updateOne({ _id: hit._id }, { $inc: { hits: 1 } }).catch(() => {}); return { redirect: hit.to, status: hit.type === 302 ? 302 : 301 }; }
  if (path === '/bespoke') return { redirect: '/book', status: 301 };
  if (PRIVATE.test(path)) return { status: 200, meta: { ...(PAGE_META[path] || { title: 'Karigari' }), path, noindex: true }, body: '' };

  if (path === '/shop') {
    const m = shopMeta(query);
    const filter = { isActive: true };
    if (query.category) filter.category = String(query.category);
    if (query.subCategory) filter.subCategory = String(query.subCategory);
    if (query.style) filter.styles = String(query.style);
    const flag = { new: 'isNewArrival', viral: 'isViral', popular: 'isFeatured' }[query.tag];
    if (flag) filter[flag] = true;
    if (query.tag === 'sale') filter.$expr = { $gt: ['$mrp', '$price'] };
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const [list, total] = await Promise.all([Product.find(filter, 'name slug price fabric').sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).lean(), Product.countDocuments(filter)]);
    const pages = Math.ceil(total / PER_PAGE);
    const base = m.path.replace(/([?&])page=\d+$/, '');
    const cat = S.tree.find((t) => t.name === query.category);
    const links = cat ? cat.subs.map((s) => a(shopHref(cat.name, s.name), s.name)) : S.tree.map((t) => a(shopHref(t.name), t.name));
    return {
      status: list.length ? 200 : 404,
      meta: { ...m, noindex: m.noindex || !list.length },
      ld: [ld.breadcrumbLd(m.crumbs), list.length && ld.itemListLd(list)],
      body: `<h1>${esc(m.hero.title)}</h1><p>${esc(m.hero.text)}</p>${links.length ? `<h2>${cat ? `${esc(cat.name)}: types` : 'Categories'}</h2>${ul(links)}` : ''}<h2>${total} pieces</h2>${ul(list.map(productLine))}${pages > 1 ? `<nav aria-label="Pages">${Array.from({ length: pages }, (_, i) => a(i ? `${base}${base.includes('?') ? '&' : '?'}page=${i + 1}` : base, String(i + 1))).join(' ')}</nav>` : ''}`,
    };
  }

  const slug = /^\/product\/([^/]+)$/.exec(path)?.[1];
  if (slug) {
    const byId = /^[a-f\d]{24}$/i.test(slug);
    const p = await Product.findOne({ [byId ? '_id' : 'slug']: slug, isActive: true }).lean();
    if (!p) return { status: 404, meta: { ...NOT_FOUND_META, path }, body: `<h1>We couldn’t find that piece</h1><p>It may have sold out or moved. ${a('/shop', 'Browse the collection')}</p>` };
    if (byId) return { redirect: `/product/${p.slug}`, status: 301 };
    const m = productMeta(p);
    const sizes = (p.sizes || []).filter((s) => s.stock > 0).map((s) => s.size);
    const more = await Product.find({ isActive: true, category: p.category, _id: { $ne: p._id } }, 'name slug price fabric').sort({ sold: -1 }).limit(8).lean();
    return {
      status: 200, meta: { ...m, type: 'product' }, ld: [ld.productLd(p), ld.breadcrumbLd(m.crumbs)],
      body: `<nav aria-label="Breadcrumb">${m.crumbs.map((c) => a(c.to, c.label)).join(' ')}</nav><h1>${esc(p.name)}</h1>${p.images?.[0] ? `<img src="${esc(sized(p.images[0].url, 800))}" alt="${esc(p.name)}" width="320" height="400">` : ''}
<p><strong>${inr(p.price)}</strong>${p.mrp > p.price ? ` <s>${inr(p.mrp)}</s>` : ''} — ${sizes.length ? 'in stock' : 'sold out'}, inclusive of all taxes.</p>${rich(p.description)}
${ul([p.fabric && `Fabric: ${esc(p.fabric)}`, p.color && `Colour: ${esc(p.color)}`, sizes.length && `Sizes available: ${esc(sizes.join(', '))}`].filter(Boolean))}<h2>You may also like</h2>${ul(more.map(productLine))}`,
    };
  }

  const key = KEY_OF[path];
  if (!key) return { status: 404, meta: { ...NOT_FOUND_META, path }, body: `<h1>This page slipped off the rack</h1><p>The page you’re looking for doesn’t exist. ${a('/', 'Back to home')}</p>` };
  const isPolicy = !PAGES[key];
  const c = isPolicy ? S.text(key) : null;
  const meta = { ...(isPolicy ? { title: `${c.title} | Karigari`, description: plain(c.intro || c.sections?.[0]?.body).slice(0, 160) } : PAGE_META[path]), path };
  const blocks = path === '/' ? [] : [ld.breadcrumbLd([{ label: 'Home', to: '/' }, { label: isPolicy ? c.title : ALL[key].label, to: path }])];
  if (key === 'faq') blocks.unshift(ld.faqLd((S.text('faq').groups || []).filter((g) => g.title).flatMap((g) => g.items || []).filter((i) => i.q && i.a).map((i) => ({ q: i.q, a: plain(i.a) }))));
  if (key === 'book') blocks.unshift(ld.serviceLd(S.site, 'Doorstep tailoring', meta.description, path));
  if (key === 'consult') blocks.unshift(ld.serviceLd(S.site, 'Designer consultation', meta.description, path), ld.faqLd(CONSULT_FAQ.map(([q, x]) => ({ q, a: x }))));
  return { status: 200, meta, ld: blocks, preload: path === '/' && S.text('home').hero?.looks?.[0]?.image, body: await (isPolicy ? policy(S, key) : PAGES[key](S)) };
}

/** Same rules as useSeo() on the website: the owner's own settings win over the built-in text. */
function headTags({ meta, ld: blocks = [], preload }, S, SITE, ld) {
  const g = S.site.seo || {};
  const o = S.seoOf(KEY_OF[meta.path.split('?')[0]]);
  const title = o.title || (meta.path === '/' && g.defaultTitle) || meta.title;
  const description = o.description || (g.autoSeo === false ? g.defaultDescription || meta.description : meta.description || g.defaultDescription) || '';
  const image = ld.abs(o.image || meta.image || g.shareImage || '/og-image.jpg');
  const noindex = o.noindex || meta.noindex;
  const url = SITE + meta.path;
  const rules = [noindex ? 'noindex' : 'index', o.nofollow || noindex ? 'nofollow' : 'follow', o.nosnippet && 'nosnippet', o.noarchive && 'noarchive', o.noimageindex ? 'noimageindex' : 'max-image-preview:large'].filter(Boolean).join(', ');
  const m = (attr, key, v) => (v ? `<meta ${attr}="${key}" content="${esc(v)}" />` : '');
  const json = (tag, data) => `<script type="application/ld+json" data-seo="${tag}">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  return {
    rules,
    html: [
      `<title>${esc(title)}</title>`, m('name', 'site-url', SITE), m('name', 'description', description), m('name', 'keywords', o.keywords || meta.keywords || g.keywords), m('name', 'robots', rules),
      `<link rel="canonical" href="${esc(url)}" />`,
      preload && `<link rel="preload" as="image" href="${esc(preload)}" fetchpriority="high" />`, // the main photo starts loading before the app does
      m('name', 'google-site-verification', g.googleVerification), m('name', 'msvalidate.01', g.bingVerification),
      m('property', 'og:site_name', S.site.brand?.name || 'Karigari'), m('property', 'og:locale', 'en_IN'), m('property', 'og:title', title), m('property', 'og:description', description), m('property', 'og:type', meta.type || 'website'), m('property', 'og:url', url), m('property', 'og:image', image),
      m('name', 'twitter:card', 'summary_large_image'), m('name', 'twitter:title', title), m('name', 'twitter:description', description), m('name', 'twitter:image', image),
      json('site', [ld.businessLd(S.site, S.socials), ld.websiteLd(S.site)]), ...blocks.filter(Boolean).map((b) => json('page', b)),
    ].filter(Boolean).join('\n    '),
  };
}

const navHtml = (S) => `<nav aria-label="Main">${[['/', 'Home'], ['/shop', 'Shop'], ...S.tree.map((t) => [shopHref(t.name), t.name]), ['/book', 'Book a tailor'], ['/consult', 'Consult a designer'], ['/about', 'About'], ['/faq', 'FAQs'], ['/contact', 'Contact']].map(([h, t]) => a(h, t)).join(' ')}</nav>`;

/** Express handler for every page address. */
export function pageHandler(indexFile) {
  const shell = fs.readFileSync(indexFile, 'utf8').replace(/<title>[\s\S]*?<\/title>\s*/, '').replace(/<meta name="description"[^>]*>\s*/, '');
  const plainShell = fs.readFileSync(indexFile, 'utf8');
  return async (req, res) => {
    res.set('Cache-Control', 'no-cache');
    try {
      const search = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
      let path = req.path;
      try { path = decodeURI(path); } catch { /* keep as typed */ }
      // one address per page: no trailing slash ("//host" must never become a redirect to another site)
      if (path.length > 1 && path.endsWith('/')) return res.redirect(301, `/${path.replace(/^\/+|\/+$/g, '')}${search}`);
      const S = await loadShared();
      const SITE = siteUrl(req);
      const ld = makeLd(SITE);
      const page = await resolve(path, req.query, search, S, ld);
      if (page.redirect) return res.redirect(page.status, page.redirect);
      const head = headTags(page, S, SITE, ld);
      if (head.rules.startsWith('noindex')) res.set('X-Robots-Tag', 'noindex, nofollow');
      // functions as replacements: "$&" in a product text must not be treated as a pattern
      const html = shell.replace('</head>', () => `  ${head.html}\n  </head>`).replace('<div id="root"></div>', () => `<div id="root">${page.body ? `<div class="ssr">${navHtml(S)}<main>${page.body}</main></div>` : ''}</div>`);
      return res.status(page.status).type('html').send(html);
    } catch (err) {
      console.error('Page render failed, sending the plain app:', err.message);
      return res.type('html').send(plainShell);
    }
  };
}
