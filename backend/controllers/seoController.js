import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Content from '../models/Content.js';
import { asyncHandler } from '../middleware/error.js';
import { siteUrl, PAGE_PATHS } from '../utils/site.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// GET /sitemap.xml — every public page, category, product type and product that has something on it.
// <lastmod> is given only where we know it: search engines stop trusting a sitemap that always says "today".
export const sitemap = asyncHandler(async (req, res) => {
  const site = siteUrl(req);
  const [products, cats, contents] = await Promise.all([
    Product.find({ isActive: true }, 'slug updatedAt images name category subCategory isNewArrival isViral isFeatured').sort({ createdAt: -1 }).lean(),
    Category.find({ active: true }).lean(),
    Content.find({}, 'key updatedAt seo.noindex').lean(),
  ]);
  const doc = Object.fromEntries(contents.map((c) => [c.key, c]));
  const latest = (test) => products.filter(test).reduce((d, p) => (!d || p.updatedAt > d ? p.updatedAt : d), null);
  const tops = cats.filter((c) => !c.parent);
  const listing = (path, test) => { const at = latest(test); return at ? { path, at } : null; }; // empty lists are left out
  const q = encodeURIComponent;
  const pages = [
    ...Object.entries(PAGE_PATHS).filter(([key]) => key !== 'track' && !doc[key]?.seo?.noindex).map(([key, path]) => ({ path, at: ['home', 'shop'].includes(key) ? latest(() => true) : doc[key]?.updatedAt })),
    listing('/shop?tag=new', (p) => p.isNewArrival), listing('/shop?tag=viral', (p) => p.isViral), listing('/shop?tag=popular', (p) => p.isFeatured),
    ...tops.map((c) => listing(`/shop?category=${q(c.name)}`, (p) => p.category === c.name)),
    ...cats.filter((c) => c.parent).map((c) => {
      const top = tops.find((t) => String(t._id) === String(c.parent));
      return top && listing(`/shop?category=${q(top.name)}&subCategory=${q(c.name)}`, (p) => p.category === top.name && p.subCategory === c.name);
    }),
  ].filter(Boolean);
  const url = ({ path, at }, extra = '') => `<url><loc>${esc(site + path)}</loc>${at ? `<lastmod>${new Date(at).toISOString()}</lastmod>` : ''}${extra}</url>`;
  const image = (u) => (u ? `<image:image><image:loc>${esc(u.startsWith('/') ? site + u : u)}</image:loc></image:image>` : '');
  const urls = [...pages.map((p) => url(p)), ...products.map((p) => url({ path: `/product/${p.slug}`, at: p.updatedAt }, image(p.images?.[0]?.url)))];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`);
});
