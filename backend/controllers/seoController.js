import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Content from '../models/Content.js';
import { asyncHandler } from '../middleware/error.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Content key → public path (pages the owner can hide from search with "noindex")
const PAGE_PATHS = {
  home: '/', shop: '/shop', book: '/book', consult: '/consult', track: '/track', about: '/about', testimonials: '/testimonials',
  faq: '/faq', contact: '/contact', 'shipping-policy': '/shipping-policy', 'return-policy': '/return-policy',
  'cancellation-policy': '/cancellation-policy', 'privacy-policy': '/privacy-policy', terms: '/terms',
};

// GET /sitemap.xml — every public page, category, product type and product.
export const sitemap = asyncHandler(async (req, res) => {
  const site = (process.env.SITE_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const [products, cats, hidden] = await Promise.all([
    Product.find({ isActive: true }, 'slug updatedAt images name').lean(),
    Category.find({ active: true }).lean(),
    Content.find({ 'seo.noindex': true }, 'key').lean(),
  ]);
  const hiddenPaths = new Set(hidden.map((h) => PAGE_PATHS[h.key]).filter(Boolean));
  const tops = cats.filter((c) => !c.parent);
  const pages = [
    ...Object.values(PAGE_PATHS).filter((p) => !hiddenPaths.has(p)),
    '/shop?tag=new', '/shop?tag=viral', '/shop?tag=popular',
    ...tops.map((c) => `/shop?category=${encodeURIComponent(c.name)}`),
    ...cats.filter((c) => c.parent).map((c) => {
      const top = tops.find((t) => String(t._id) === String(c.parent));
      return top ? `/shop?category=${encodeURIComponent(top.name)}&subCategory=${encodeURIComponent(c.name)}` : null;
    }).filter(Boolean),
  ];
  const now = new Date().toISOString();
  const urls = [
    ...pages.map((p) => `<url><loc>${esc(site + p)}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>${p === '/' ? '1.0' : '0.8'}</priority></url>`),
    ...products.map((p) => `<url><loc>${esc(`${site}/product/${p.slug}`)}</loc><lastmod>${new Date(p.updatedAt).toISOString()}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority>${p.images?.[0] ? `<image:image><image:loc>${esc(p.images[0].url)}</image:loc><image:title>${esc(p.name)}</image:title></image:image>` : ''}</url>`),
  ];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>`);
});
