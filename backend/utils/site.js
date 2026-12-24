/** The website's public address, without a trailing slash. Set SITE_URL when live. */
export const siteUrl = (req) => {
  const set = process.env.SITE_URL || process.env.CLIENT_URL?.split(',')[0] || process.env.RENDER_EXTERNAL_URL;
  if (set) return set.trim().replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production' && req) return `${req.protocol}://${req.get('host')}`;
  return 'http://localhost:5173';
};

/** Content key → public path (every page a visitor can open that isn't a product or a category). */
export const PAGE_PATHS = {
  home: '/', shop: '/shop', book: '/book', consult: '/consult', track: '/track', about: '/about', testimonials: '/testimonials',
  faq: '/faq', contact: '/contact', 'shipping-policy': '/shipping-policy', 'return-policy': '/return-policy',
  'cancellation-policy': '/cancellation-policy', 'privacy-policy': '/privacy-policy', terms: '/terms',
};
