// Titles, descriptions and schema.org data for every public page. Plain JS with no browser or React
// code, because two places use it: the website (lib/seo.js) and the server, which puts the same data
// into the HTML it sends (backend/utils/seoRender.js). Change a title here and both stay in step.
export const SITE_NAME = 'Karigari';
export const FREE_SHIPPING_ABOVE = 2999;
export const SHIPPING_FEE = 99;
export const RETURN_DAYS = 7;

export const SHOP_HEROES = {
  '': { title: 'The Collection', text: 'Ready-to-wear for men, women and kids — every piece can also be made to your measurements.', img: 9824794 },
  Women: { title: 'Women', text: 'Lehengas, sarees, kurtis, gowns, dresses and co-ords — ethnic, Indo-Western and Western.', img: 12791932 },
  Men: { title: 'Men', text: 'Sherwanis, kurtas, Jodhpuris, suits, blazers and shirts — tailored to sit right.', img: 37439727 },
  Kids: { title: 'Kids', text: 'Festive lehengas, kurta sets, little sherwanis and party wear.', img: 12100636 },
  Accessories: { title: 'Accessories', text: 'Juttis, mojaris and jewellery — the finishing touches.', img: 29761842 },
};
export const TAG_HEROES = {
  new: { title: 'New arrivals', text: 'Fresh from the studio — the latest pieces across every wardrobe.' },
  viral: { title: 'Viral right now', text: 'The looks everyone is asking about — seen on reels this season.' },
  popular: { title: 'Most popular', text: 'Our bestsellers — loved, re-ordered and recommended.' },
  sale: { title: 'On sale', text: 'Craft at a better price — while sizes last.' },
};

export const PAGE_META = {
  '/': { title: 'Karigari — Ready-to-Wear & Doorstep Tailoring in Jaipur', description: 'Shop men’s, women’s and kids’ ethnic, Indo-Western and Western wear, or book a tailor at home in Jaipur — measured at your door, stitched by karigars, delivered back to you.' },
  '/book': { title: 'Book a Tailor at Home in Jaipur | Karigari', description: 'Book a tailor at home in Jaipur: we take measurements, pick up your fabric, stitch in our studio and deliver back. No payment at booking — you get a quote after the visit.' },
  '/consult': { title: 'Consult a Fashion Designer in Jaipur | Karigari', description: 'Talk to a Karigari designer about bridal wear, occasion outfits, fabric and fit — by phone, WhatsApp, video or at our Jaipur studio.' },
  '/track': { title: 'Track Your Tailoring Booking | Karigari', description: 'Check the live status of your Karigari doorstep tailoring booking with your booking ID and mobile number.' },
  '/about': { title: 'Our Story — Tailoring & Ready-to-Wear in Jaipur | Karigari', description: 'Karigari designs and tailors clothing for men, women and kids in Jaipur: ready-to-wear collections, made-to-measure outfits, wedding wardrobes and doorstep tailoring.' },
  '/testimonials': { title: 'Customer Reviews & Stories | Karigari Jaipur', description: 'What customers say about Karigari’s doorstep tailoring and ready-to-wear in Jaipur — written reviews and video stories.' },
  '/contact': { title: 'Contact Karigari — Tailoring & Orders in Jaipur', description: 'Questions about an order, sizing or a custom outfit? Call, WhatsApp, email or message the Karigari studio in Jaipur.' },
  '/faq': { title: 'FAQs — Orders, Delivery & Doorstep Tailoring | Karigari', description: 'Quick answers about Karigari orders, delivery, returns, sizing and doorstep tailoring in Jaipur.' },
  '/cart': { title: 'Your Bag | Karigari', noindex: true },
  '/wishlist': { title: 'Your Wishlist | Karigari', noindex: true },
  '/checkout': { title: 'Checkout | Karigari', noindex: true },
  '/login': { title: 'Sign In | Karigari', noindex: true },
  '/register': { title: 'Create Your Account | Karigari', noindex: true },
  '/account': { title: 'My Account | Karigari', noindex: true },
};
export const NOT_FOUND_META = { title: 'Page Not Found | Karigari', noindex: true };

/** Shown on the consultation page and published as FAQ data. */
export const CONSULT_FAQ = [
  ['Is the consultation free?', 'A first conversation to understand what you need is free. If you go ahead, the designer will share a quote for the work.'],
  ['What can I ask about?', 'Anything design-related — outfit ideas, which fabric suits a design, bridal looks, colour combinations, fit problems with an existing garment.'],
  ['Can I share pictures?', 'Yes — attach up to 4 reference photos below, or send them on WhatsApp after you submit.'],
];

/** The questions people ask before their first booking — home page. Taken from the FAQ page's own answers. */
export const homeFaqs = (faq, n = 6) => {
  const items = (faq?.groups || []).flatMap((g) => (g.items || []).filter((i) => i.q && i.a).map((i) => ({ ...i, group: g.title })));
  const first = /tailor|areas|pay when i book|alteration|return policy|long will delivery|payment method/i;
  return [...items.filter((i) => /tailoring/i.test(i.group)), ...items.filter((i) => !/tailoring/i.test(i.group) && first.test(i.q))].slice(0, n);
};

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const pick = (v) => String(v ?? '').trim();

/** Shop page for a set of filters (plain object of the query string). Only category / type / collection /
 *  tag pages are pages of their own; size, colour, price, sort and search point back to them. */
export function shopMeta(q = {}) {
  const category = pick(q.category); const sub = pick(q.subCategory); const style = pick(q.style); const tag = TAG_HEROES[q.tag] ? q.tag : '';
  const base = SHOP_HEROES[category] || (category ? { ...SHOP_HEROES[''], title: category } : SHOP_HEROES['']);
  const th = TAG_HEROES[tag];
  const heading = [th?.title || sub || style || (category ? base.title : ''), (th || sub || style) && category ? category : ''].filter(Boolean).join(' · ') || base.title;
  const text = th?.text || base.text;
  const forWho = category && category !== 'Accessories' ? ` for ${category}` : '';
  let title;
  if (th) title = `${th.title}${forWho} | Karigari Jaipur`;
  else if (sub) title = `${sub}${forWho} — Buy Online or Made to Measure | Karigari`;
  else if (style) title = `${style} Wear${forWho} | Karigari Jaipur`;
  else if (category === 'Accessories') title = 'Juttis, Mojaris & Jewellery | Karigari Jaipur';
  else if (category) title = `${category}’s Clothing — Ethnic & Western Wear | Karigari`.replace('Kids’s', 'Kids’');
  else title = 'Shop Ready-to-Wear for Women, Men & Kids | Karigari';
  const lead = sub ? `${sub}${forWho} from Karigari, Jaipur.` : text;
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const keep = new URLSearchParams();
  if (category) keep.set('category', category);
  if (sub) keep.set('subCategory', sub);
  if (style && !sub) keep.set('style', style);
  if (tag) keep.set('tag', tag);
  if (page > 1) keep.set('page', String(page));
  const qs = keep.toString().replace(/\+/g, '%20');
  return {
    hero: { ...base, title: heading, text },
    title: page > 1 ? title.replace(' | ', ` (page ${page}) | `) : title,
    description: `${lead} Order online with cash on delivery across India, or get it made to your measurements in Jaipur.`,
    path: `/shop${qs ? `?${qs}` : ''}`,
    noindex: Boolean(pick(q.keyword)),
    crumbs: [{ label: 'Home', to: '/' }, { label: 'Shop', to: '/shop' }, ...(category ? [{ label: category, to: `/shop?category=${encodeURIComponent(category)}` }] : []), ...(category && sub ? [{ label: sub, to: `/shop?category=${encodeURIComponent(category)}&subCategory=${encodeURIComponent(sub)}` }] : [])],
  };
}

export function productMeta(p) {
  return {
    title: p.seo?.title || `${p.name} — ${p.category} ${p.subCategory || ''}`.trim() + ' | Karigari',
    description: p.seo?.description || `${p.name} in ${p.color || 'multiple colours'}${p.fabric ? `, ${p.fabric.toLowerCase()}` : ''} — ${inr(p.price)}. Ready to wear or made to your measurements. Cash on delivery across India.`,
    keywords: p.seo?.keywords || undefined,
    path: `/product/${p.slug}`,
    image: p.images?.[0]?.url,
    crumbs: [{ label: 'Home', to: '/' }, { label: p.category, to: `/shop?category=${encodeURIComponent(p.category)}` }, { label: p.name, to: `/product/${p.slug}` }],
  };
}

/** A social link counts only when it leads to a profile, not to instagram.com itself. */
export const isProfileUrl = (u = '') => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && (x.pathname.length > 1 || x.search.length > 1); } catch { return false; } };

/** schema.org builders for a given site address. */
export function makeLd(SITE_URL) {
  const abs = (u) => (u && u.startsWith('/') ? SITE_URL + u : u);
  const ctx = { '@context': 'https://schema.org' };
  return {
    abs,
    businessLd(site, socials = []) {
      const g = site.seo || {};
      const name = site.brand?.name || SITE_NAME;
      const sameAs = [...new Set([...(g.sameAs || []), ...socials])].filter(isProfileUrl);
      return {
        ...ctx,
        '@type': [...new Set([g.businessType || 'ClothingStore', 'LocalBusiness'])],
        '@id': `${SITE_URL}/#business`,
        name,
        ...(name === SITE_NAME && { alternateName: 'Karigari Shop' }),
        url: `${SITE_URL}/`,
        logo: abs(site.brand?.logo?.url) || `${SITE_URL}/icon-512.png`,
        image: abs(g.shareImage || site.brand?.logo?.url) || `${SITE_URL}/og-image.jpg`,
        description: g.defaultDescription || PAGE_META['/'].description,
        ...(sameAs.length && { sameAs }),
        ...(g.openingHours && { openingHours: g.openingHours }),
        telephone: site.phone,
        email: site.email,
        contactPoint: { '@type': 'ContactPoint', contactType: 'customer service', telephone: site.phone, email: site.email, areaServed: 'IN', availableLanguage: ['en', 'hi'] },
        address: { '@type': 'PostalAddress', ...(g.address && { streetAddress: g.address }), addressLocality: site.city, addressRegion: 'Rajasthan', addressCountry: 'IN' },
        areaServed: [{ '@type': 'City', name: site.city }, ...(site.areas || []).map((a) => ({ '@type': 'Place', name: `${a.area || site.city} ${a.pincode}` }))],
        priceRange: '₹₹',
        currenciesAccepted: 'INR',
        makesOffer: [
          ['Doorstep tailoring', 'A tailor visits your home for measurements and fabric pickup; the garment is stitched and delivered back.', '/book'],
          ['Designer consultation', 'Design, fabric and fit advice by phone, WhatsApp, video or studio visit.', '/consult'],
          ['Alterations', 'Fit fixes, resizing and repairs picked up from home.', '/book?garment=Alteration'],
        ].map(([n, description, u]) => ({ '@type': 'Offer', url: SITE_URL + u, itemOffered: { '@type': 'Service', name: n, description } })),
      };
    },
    websiteLd: (site) => ({
      ...ctx, '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: site.brand?.name || SITE_NAME, url: `${SITE_URL}/`, inLanguage: 'en-IN', publisher: { '@id': `${SITE_URL}/#business` },
      potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/shop?keyword={search_term_string}` }, 'query-input': 'required name=search_term_string' },
    }),
    breadcrumbLd: (items) => ({ ...ctx, '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, item: SITE_URL + (it.to || '') })) }),
    itemListLd: (products) => ({ ...ctx, '@type': 'ItemList', itemListElement: (products || []).slice(0, 24).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/product/${p.slug}`, name: p.name })) }),
    faqLd: (faqs) => ({ ...ctx, '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }),
    serviceLd: (site, name, description, path) => ({ ...ctx, '@type': 'Service', name, description, serviceType: name, url: SITE_URL + path, provider: { '@id': `${SITE_URL}/#business` }, areaServed: { '@type': 'City', name: site.city } }),
    productLd(p) {
      const stock = p.totalStock ?? (p.sizes || []).reduce((n, s) => n + (s.stock || 0), 0);
      const days = (min, max) => ({ '@type': 'QuantitativeValue', minValue: min, maxValue: max, unitCode: 'DAY' });
      return {
        ...ctx,
        '@type': 'Product',
        name: p.name,
        description: (p.description || '').split('\n')[0],
        image: (p.images || []).map((i) => abs(i.url)),
        sku: p.sku || String(p._id),
        brand: { '@type': 'Brand', name: SITE_NAME },
        category: [p.category, p.subCategory].filter(Boolean).join(' > '),
        ...(p.color && { color: p.color }),
        ...(p.fabric && { material: p.fabric }),
        ...(p.reviewCount > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount, bestRating: 5 } }),
        offers: {
          '@type': 'Offer',
          url: `${SITE_URL}/product/${p.slug}`,
          priceCurrency: 'INR',
          price: p.price,
          availability: stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: { '@id': `${SITE_URL}/#business` },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: { '@type': 'MonetaryAmount', value: p.price >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE, currency: 'INR' },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
            deliveryTime: { '@type': 'ShippingDeliveryTime', handlingTime: days(2, 4), transitTime: days(3, 4) },
          },
          hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'IN', returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow', merchantReturnDays: RETURN_DAYS, returnMethod: 'https://schema.org/ReturnByMail', merchantReturnLink: `${SITE_URL}/return-policy` },
        },
      };
    },
  };
}
