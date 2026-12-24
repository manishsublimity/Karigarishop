import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { LogoMark } from '../components/Logo';
import { PageHead, Card, Field, Toggle, MediaPicker, HelpBox, SerpPreview } from './kit';

function useSettings(pick) {
  const [s, setS] = useState(null);
  const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/admin/settings').then((r) => { const v = pick(r.data); setS(v); setSaved(JSON.stringify(v)); }).catch((e) => toast.error(errMsg(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (body, msg = 'Saved') => {
    setBusy(true);
    try { const { data } = await api.put('/admin/settings', body); const v = pick(data); setS(v); setSaved(JSON.stringify(v)); toast.success(msg); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return { s, setS, dirty: s && saved !== JSON.stringify(s), busy, save };
}

function SaveBar({ dirty, busy, onSave, note }) {
  return (
    <div className="savebar">
      <span className="grow">{dirty ? <span className="dirty">● Unsaved changes</span> : note || 'All changes saved'}</span>
      <button type="button" className="ab ab-primary" onClick={onSave} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  );
}

/* ------------------------------ Logo & brand ------------------------------ */
export function BrandSettings() {
  const { s, setS, dirty, busy, save } = useSettings((d) => ({ brand: { name: 'Karigari', tagline: '', logoHeight: 36, showName: true, ...(d.brand || {}) }, phone: d.phone, email: d.email, whatsapp: d.whatsapp, city: d.city }));
  if (!s) return <Loader />;
  const b = s.brand;
  const setB = (k) => (v) => setS({ ...s, brand: { ...b, [k]: v?.target ? v.target.value : v } });
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  return (
    <div>
      <PageHead title="Logo & brand" sub="Your store name, logo, browser-tab icon and contact details. They update everywhere on the website — header, footer, emails, Google." />
      <div className="grid-main">
        <div>
          <Card title="Store name & logo" icon="image">
            <div className="stack">
              <div className="fgrid">
                <Field label="Store name"><input className="fi" value={b.name} onChange={setB('name')} /></Field>
                <Field label="Tagline" optional><input className="fi" value={b.tagline || ''} onChange={setB('tagline')} placeholder="Ready-to-wear & doorstep tailoring" /></Field>
              </div>
              <Field label="Logo" optional help="PNG or SVG with a transparent background works best. If empty, the built-in “K” monogram is used.">
                <MediaPicker value={b.logo} onChange={setB('logo')} contain />
              </Field>
              <Field label={`Logo height — ${b.logoHeight}px`}>
                <input type="range" min="20" max="80" value={b.logoHeight} onChange={(e) => setB('logoHeight')(Number(e.target.value))} />
              </Field>
              <Toggle checked={b.showName} onChange={setB('showName')} label="Show the store name next to the logo" hint="Turn off if your logo already contains the name." />
              <Field label="Browser tab icon (favicon)" optional help="A small square image, 64 × 64 px or larger.">
                <MediaPicker value={b.favicon} onChange={setB('favicon')} contain />
              </Field>
            </div>
          </Card>
          <Card title="Contact details" icon="phone" sub="Shown in the header, footer, contact page and used for the WhatsApp button.">
            <div className="fgrid">
              <Field label="Phone" help="10-digit mobile or landline">
                <span className="prefix-in flag"><span>🇮🇳 +91</span><input value={(s.phone || '').replace(/^\+?91\s*/, '')} onChange={(e) => setS({ ...s, phone: `+91 ${e.target.value.replace(/[^\d ]/g, '').slice(0, 14)}` })} inputMode="tel" placeholder="93093 92660" /></span>
              </Field>
              <Field label="WhatsApp number" help="The number customers message — 10 digits">
                <span className="prefix-in flag"><span>🇮🇳 +91</span><input value={(s.whatsapp || '').replace(/^91/, '')} onChange={(e) => setS({ ...s, whatsapp: `91${e.target.value.replace(/\D/g, '').slice(0, 10)}` })} inputMode="numeric" placeholder="9309392660" /></span>
              </Field>
              <Field label="Email"><input className="fi" type="email" value={s.email || ''} onChange={set('email')} /></Field>
              <Field label="City"><input className="fi" value={s.city || ''} onChange={set('city')} /></Field>
            </div>
          </Card>
        </div>
        <div className="sticky-col">
          <Card title="Preview" icon="eye">
            <div style={{ padding: 18, border: '1px solid var(--a-line-2)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: 'var(--a-line-2)' }}>
              {b.logo?.url ? <img src={b.logo.url} alt="" style={{ height: b.logoHeight, width: 'auto', maxWidth: 220, objectFit: 'contain' }} /> : <LogoMark size={b.logoHeight} />}
              {b.showName && <span style={{ fontFamily: 'var(--display)', fontSize: Math.round(b.logoHeight * 0.75), fontWeight: 500 }}>{b.name}</span>}
            </div>
            <p className="fld-help" style={{ marginTop: 10 }}>This is how the header shows your brand.</p>
          </Card>
        </div>
      </div>
      <SaveBar dirty={dirty} busy={busy} onSave={() => save({ brand: { ...b, logo: b.logo || {}, favicon: b.favicon || {} }, phone: s.phone, email: s.email, whatsapp: s.whatsapp, city: s.city }, 'Saved — live on the website')} />
    </div>
  );
}

/* ------------------------------ SEO & marketing ------------------------------ */
export function SeoSettings() {
  const { s, setS, dirty, busy, save } = useSettings((d) => ({ ...(d.seo || {}), sameAs: d.seo?.sameAs || [] }));
  const [social, setSocial] = useState('');
  if (!s) return <Loader />;
  const set = (k) => (v) => setS({ ...s, [k]: v?.target ? v.target.value : v });
  const site = window.location.origin;
  return (
    <div>
      <PageHead title="SEO & marketing" sub="Help people find you on Google, Bing and AI assistants (ChatGPT, Gemini, Perplexity) — and connect your analytics and ad accounts." />
      <HelpBox>
        <strong>Already done for you:</strong> every page has its own title & description, products and FAQs carry Google “rich result” data (price, stock, ratings, questions), and a sitemap lists all pages and products.
        Each page's own search text is edited in <strong>Website → Pages</strong>, each product's in its edit page, and each category's in <strong>Categories</strong>.
      </HelpBox>
      <div className="grid-main">
        <div>
          <Card title="Default search listing" icon="globe" sub="Used on pages that don't have their own.">
            <div className="stack">
              <SerpPreview title={s.defaultTitle} description={s.defaultDescription} />
              <Field label="Home page title" count={(s.defaultTitle || '').length} max={60}><input className="fi" value={s.defaultTitle || ''} onChange={set('defaultTitle')} /></Field>
              <Field label="Added after every page title" help="e.g. “ — Karigari”. Keep it short."><input className="fi" value={s.titleSuffix || ''} onChange={set('titleSuffix')} /></Field>
              <Field label="Default description" count={(s.defaultDescription || '').length} max={160}><textarea className="fi" rows={3} value={s.defaultDescription || ''} onChange={set('defaultDescription')} /></Field>
              <Field label="Main keywords" help="Comma separated — what customers search for, including your city."><textarea className="fi" rows={2} value={s.keywords || ''} onChange={set('keywords')} /></Field>
              <Field label="Default share image" optional help="Shown when a link to your site is shared. 1200 × 630 px."><MediaPicker value={s.shareImage} onChange={(m) => set('shareImage')(m?.url || '')} /></Field>
            </div>
          </Card>
          <Card title="Local business (Google Maps & AI answers)" icon="pin">
            <div className="stack">
              <div className="fgrid">
                <Field label="Business type"><select className="fi" value={s.businessType || 'ClothingStore'} onChange={set('businessType')}>{['ClothingStore', 'TailorShop', 'LocalBusiness', 'Store'].map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Opening hours" optional help="e.g. Mo-Sa 10:00-20:00"><input className="fi" value={s.openingHours || ''} onChange={set('openingHours')} /></Field>
              </div>
              <Field label="Studio / shop address" optional><textarea className="fi" rows={2} value={s.address || ''} onChange={set('address')} /></Field>
              <Field label="Your social profiles" help="Instagram, YouTube, Facebook, Google Business… Search engines link them to your store.">
                <div className="stack" style={{ gap: 6 }}>
                  {s.sameAs.map((u, i) => (
                    <div key={u + i} className="row" style={{ flexWrap: 'nowrap' }}>
                      <input className="fi" value={u} onChange={(e) => set('sameAs')(s.sameAs.map((x, j) => (j === i ? e.target.value : x)))} />
                      <button type="button" className="ab ab-icon ab-ghost ab-danger" onClick={() => set('sameAs')(s.sameAs.filter((_, j) => j !== i))} aria-label="Remove"><Icon name="close" size={14} /></button>
                    </div>
                  ))}
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <input className="fi" value={social} onChange={(e) => setSocial(e.target.value)} placeholder="https://www.instagram.com/yourstore" />
                    <button type="button" className="ab" disabled={!/^https?:\/\//.test(social)} onClick={() => { set('sameAs')([...s.sameAs, social]); setSocial(''); }}>Add</button>
                  </div>
                </div>
              </Field>
              <Field label="About your business — for AI assistants" optional help="A few plain sentences: what you sell, what makes you different, who you serve, prices, areas. Published at /llms.txt so AI tools describe you correctly.">
                <textarea className="fi" rows={5} value={s.aiSummary || ''} onChange={set('aiSummary')} placeholder="Karigari is a Jaipur clothing studio offering ready-to-wear for men, women and kids, and doorstep tailoring: a tailor visits your home…" />
              </Field>
            </div>
          </Card>
        </div>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <Card title="Analytics & ads" icon="chart" sub="Paste the IDs from your accounts — the tracking code is added for you.">
            <div className="stack">
              <Field label="Google Analytics 4" optional help="Measurement ID, starts with G-"><input className="fi" value={s.gaId || ''} onChange={set('gaId')} placeholder="G-XXXXXXXXXX" /></Field>
              <Field label="Google Tag Manager" optional><input className="fi" value={s.gtmId || ''} onChange={set('gtmId')} placeholder="GTM-XXXXXXX" /></Field>
              <Field label="Google Ads" optional help="Conversion ID, starts with AW-"><input className="fi" value={s.googleAdsId || ''} onChange={set('googleAdsId')} placeholder="AW-123456789" /></Field>
              <Field label="Meta (Facebook / Instagram) Pixel" optional><input className="fi" value={s.metaPixelId || ''} onChange={set('metaPixelId')} placeholder="123456789012345" /></Field>
            </div>
          </Card>
          <Card title="Search Console verification" icon="check">
            <div className="stack">
              <Field label="Google" optional help="From Search Console → HTML tag → the content=&quot;…&quot; value."><input className="fi" value={s.googleVerification || ''} onChange={set('googleVerification')} /></Field>
              <Field label="Bing" optional><input className="fi" value={s.bingVerification || ''} onChange={set('bingVerification')} /></Field>
            </div>
          </Card>
          <Card title="Automatic SEO" icon="zap" sub="Works by itself — you only add your own text where you want to.">
            <div className="stack">
              <Toggle checked={s.autoSeo !== false} onChange={set('autoSeo')} label="Write Google titles & descriptions automatically" hint="Every page, product and category without its own text gets one built from its name, category, price and city." />
              <Toggle checked={s.allowAiBots !== false} onChange={set('allowAiBots')} label="Let AI assistants read the site" hint="ChatGPT, Claude, Perplexity and Google AI can quote your products and answers (recommended)." />
              <Link className="ab ab-sm" to="/admin/seo-overview" style={{ justifySelf: 'start' }}><Icon name="zap" size={13} /> Keyword ideas & quick fixes</Link>
            </div>
          </Card>
          <Card title="Files search engines read" icon="file">
            <div className="stack" style={{ gap: 8 }}>
              {[['/sitemap.xml', 'Sitemap — submit this in Search Console'], ['/robots.txt', 'Robots — what crawlers may read'], ['/llms.txt', 'Summary for AI assistants']].map(([p, l]) => (
                <a key={p} className="li" style={{ border: '1px solid var(--a-line)', borderRadius: 10, padding: '8px 10px', textDecoration: 'none', color: 'inherit' }} href={`/api${p}`} target="_blank" rel="noreferrer">
                  <span className="grow"><strong>{p}</strong><span className="muted small">{l}</span></span><Icon name="external" size={14} />
                </a>
              ))}
              <p className="fld-help">Your live address will be {site}/sitemap.xml once the site is online.</p>
              <Field label="Extra robots.txt lines" optional><textarea className="fi" rows={2} value={s.robotsExtra || ''} onChange={set('robotsExtra')} placeholder="Disallow: /some-private-page" /></Field>
            </div>
          </Card>
        </div>
      </div>
      <SaveBar dirty={dirty} busy={busy} onSave={() => save({ seo: s }, 'Saved — live on the website')} />
    </div>
  );
}
