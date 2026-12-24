import { useEffect } from 'react';
import { useSite } from '../context/SiteContext';
import { usePageSeo } from './content';
import { SITE_NAME, makeLd } from './seoData';

// SEO / AEO / GEO helpers.
//  - SEO: unique <title>, meta description, canonical, Open Graph & Twitter cards per page.
//  - AEO / GEO (answer & generative engines): schema.org JSON-LD (Organization, ClothingStore with
//    service area, Product + Offer, BreadcrumbList, FAQPage, ItemList) so search & AI assistants can
//    quote prices, availability, services and answers directly. See also /llms.txt.
//  The server sends the same tags and the page's text in the first HTML (backend/utils/seoRender.js).

// the server writes the real address into <meta name="site-url">, so canonicals stay right on any domain
const serverUrl = typeof document !== 'undefined' && document.querySelector('meta[name="site-url"]')?.content;
export const SITE_URL = (serverUrl || import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');

const ld = makeLd(SITE_URL);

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
  const image = ld.abs(o.image || baseImage || g.shareImage || '/og-image.jpg');
  const keywords = o.keywords || baseKeywords || g.keywords;
  const noindex = o.noindex || baseNoindex;
  useEffect(() => {
    if (!title) return;
    const url = SITE_URL + (path ?? window.location.pathname);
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

/** Site-wide business entity: who we are, where we serve, what we offer (helps local & AI search). */
export function useSiteLd(site, socials = []) {
  useSiteHead(site);
  useEffect(() => {
    if (!site?.city) return;
    const data = [ld.businessLd(site, socials), ld.websiteLd(site)];
    let s = document.head.querySelector('script[data-seo="site"]');
    if (!s) {
      s = document.createElement('script');
      s.type = 'application/ld+json';
      s.dataset.seo = 'site';
      document.head.appendChild(s);
    }
    s.textContent = JSON.stringify(data);
  }, [site, socials.join()]); // eslint-disable-line react-hooks/exhaustive-deps
}

export const { breadcrumbLd, productLd, itemListLd, faqLd, serviceLd } = ld;
