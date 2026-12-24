import { useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { usePageSeo } from './content';

// SEO / AEO / GEO helpers.
//  - SEO: unique <title>, meta description, canonical, Open Graph & Twitter cards per page.
//  - AEO / GEO (answer & generative engines): schema.org JSON-LD (Organization, ClothingStore with
//    service area, Product + Offer, BreadcrumbList, FAQPage, ItemList) so search & AI assistants can
//    quote prices, availability, services and answers directly. See also public/llms.txt.
export const SITE_NAME = 'Karigari';
export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');

function setMeta(attr, key, content) {
  if (content == null) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** Page-level JSON-LD blocks (replaced on every page change). */
function setJsonLd(blocks) {
  document.head.querySelectorAll('script[data-seo="page"]').forEach((s) => s.remove());
  (blocks || []).filter(Boolean).forEach((b) => {
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.dataset.seo = 'page';
    s.textContent = JSON.stringify(b);
    document.head.appendChild(s);
  });
}

export function useSeo({ title: baseTitle, description: baseDesc, path, image: baseImage, type = 'website', jsonLd, noindex: baseNoindex = false, keywords: baseKeywords } = {}, deps = []) {
  // Owner's overrides: Admin → Website → Pages → (page) → Google & sharing, and Settings → SEO for defaults
  const site = useSite();
  const o = usePageSeo(path ?? (typeof window !== 'undefined' ? window.location.pathname : '/'));
  const g = site.seo || {};
  const title = o.title || (path === '/' && g.defaultTitle) || baseTitle;
  // Auto SEO (Settings → SEO): each page writes its own description; when switched off, pages without
  // their own text use the site-wide default instead.
  const description = o.description || (g.autoSeo === false ? g.defaultDescription || baseDesc : baseDesc || g.defaultDescription);
  const image = o.image || baseImage || g.shareImage;
  const keywords = o.keywords || baseKeywords || g.keywords;
  const noindex = o.noindex || baseNoindex;
  useEffect(() => {
    if (!title) return;
    const url = SITE_URL + (path ?? window.location.pathname + window.location.search);
    document.title = title;
    setMeta('name', 'description', description);
    if (keywords) setMeta('name', 'keywords', keywords);
    // per-page rules from Admin → Website pages → (page) → Google & sharing
    const rules = [
      noindex ? 'noindex' : 'index',
      o.nofollow || noindex ? 'nofollow' : 'follow',
      o.nosnippet && 'nosnippet',
      o.noarchive && 'noarchive',
      o.noimageindex ? 'noimageindex' : 'max-image-preview:large',
    ].filter(Boolean).join(', ');
    setMeta('name', 'robots', rules);
    setLink('canonical', url);
    setMeta('property', 'og:site_name', site.brand?.name || SITE_NAME);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', url);
    if (image) setMeta('property', 'og:image', image);
    setMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    if (image) setMeta('name', 'twitter:image', image);
    setJsonLd(jsonLd);
  }, [title, description, path, image, noindex, keywords, o.nofollow, o.nosnippet, o.noarchive, o.noimageindex, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Site-wide business entity: who we are, where we serve, what we offer (helps local & AI search). */
/** Load a script tag once (analytics / ads). */
function addScript(id, src, inline) {
  if (document.getElementById(id)) return;
  const el = document.createElement('script');
  el.id = id;
  if (src) { el.async = true; el.src = src; }
  if (inline) el.textContent = inline;
  document.head.appendChild(el);
}

/** Verification tags, favicon and the analytics / ads tags set in Admin → Settings → SEO & marketing. */
function useSiteHead(site) {
  useEffect(() => {
    if (!site?.loaded) return;
    const g = site.seo || {};
    if (g.googleVerification) setMeta('name', 'google-site-verification', g.googleVerification);
    if (g.bingVerification) setMeta('name', 'msvalidate.01', g.bingVerification);
    if (site.brand?.favicon?.url) setLink('icon', site.brand.favicon.url);
    const valid = (v, rx) => v && rx.test(v);
    const gtag = [valid(g.gaId, /^G-[A-Z0-9]+$/i) && g.gaId, valid(g.googleAdsId, /^AW-\d+$/i) && g.googleAdsId].filter(Boolean);
    if (gtag.length) {
      addScript('gtag-lib', `https://www.googletagmanager.com/gtag/js?id=${gtag[0]}`);
      addScript('gtag-init', null, `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());${gtag.map((id) => `gtag('config','${id}');`).join('')}`);
    }
    if (valid(g.gtmId, /^GTM-[A-Z0-9]+$/i)) addScript('gtm', null, `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${g.gtmId}');`);
    if (valid(g.metaPixelId, /^\d{6,20}$/)) addScript('fb-pixel', null, `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${g.metaPixelId}');fbq('track','PageView');`);
  }, [site?.loaded]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function useSiteLd(site) {
  useSiteHead(site);
  useEffect(() => {
    if (!site?.city) return;
    const g = site.seo || {};
    const name = site.brand?.name || SITE_NAME;
    const ld = {
      '@context': 'https://schema.org',
      '@type': [g.businessType || 'ClothingStore', 'LocalBusiness'],
      '@id': `${SITE_URL}/#business`,
      name,
      url: SITE_URL,
      logo: site.brand?.logo?.url || `${SITE_URL}/favicon.svg`,
      image: g.shareImage || site.brand?.logo?.url || `${SITE_URL}/favicon.svg`,
      description: g.defaultDescription || `Ready-to-wear men's, women's and kids' clothing and doorstep tailoring in ${site.city}: home measurement, fabric pickup, custom stitching and delivery.`,
      ...(g.sameAs?.length && { sameAs: g.sameAs }),
      ...(g.openingHours && { openingHours: g.openingHours }),
      telephone: site.phone,
      email: site.email,
      address: { '@type': 'PostalAddress', ...(g.address && { streetAddress: g.address }), addressLocality: site.city, addressRegion: 'Rajasthan', addressCountry: 'IN' },
      areaServed: (site.areas || []).map((a) => ({ '@type': 'Place', name: `${a.area || site.city} ${a.pincode}` })),
      priceRange: '₹₹',
      makesOffer: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Doorstep tailoring', description: 'A tailor visits your home for measurements and fabric pickup; the garment is stitched and delivered back.' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Designer consultation', description: 'Design, fabric and fit advice by phone, WhatsApp, video or studio visit.' } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Alterations', description: 'Fit fixes, resizing and repairs picked up from home.' } },
      ],
      potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/shop?keyword={search_term_string}`, 'query-input': 'required name=search_term_string' },
    };
    let s = document.head.querySelector('script[data-seo="site"]');
    if (!s) {
      s = document.createElement('script');
      s.type = 'application/ld+json';
      s.dataset.seo = 'site';
      document.head.appendChild(s);
    }
    s.textContent = JSON.stringify(ld);
  }, [site]);
}

export const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.label, item: SITE_URL + (it.to || '') })),
});

export const productLd = (p) => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: p.name,
  description: (p.description || '').split('\n')[0],
  image: (p.images || []).map((i) => i.url),
  sku: p._id,
  brand: { '@type': 'Brand', name: SITE_NAME },
  category: [p.category, p.subCategory].filter(Boolean).join(' > '),
  color: p.color,
  material: p.fabric,
  ...(p.reviewCount > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount, bestRating: 5 } }),
  offers: {
    '@type': 'Offer',
    url: `${SITE_URL}/product/${p.slug}`,
    priceCurrency: 'INR',
    price: p.price,
    availability: p.totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@type': 'Organization', name: SITE_NAME },
  },
});

export const itemListLd = (products) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: (products || []).slice(0, 24).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/product/${p.slug}`, name: p.name })),
});

export const faqLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
