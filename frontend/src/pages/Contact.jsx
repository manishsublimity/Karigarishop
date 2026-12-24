import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSite, whatsappLink } from '../context/SiteContext';
import Icon from '../components/Icon';
import { Breadcrumbs } from '../components/ui';
import { useContent } from '../lib/content';
import { fill, PAGES } from '../lib/cms';
import { useSeo, breadcrumbLd } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

// A page of its own (no policy sidebar). Cards, hours, address and texts: Admin → Website pages → Contact us.
export default function Contact() {
  const { user } = useAuth();
  const site = useSite();
  const { c } = useContent('contact');
  const [topics, setTopics] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useSeo({ ...PAGE_META['/contact'], path: '/contact', jsonLd: [breadcrumbLd([{ label: 'Home', to: '/' }, { label: c.top.title, to: '/contact' }])] }, [c.top.title, c.top.intro]);
  useEffect(() => { api.get('/contact/meta').then((r) => setTopics(r.data.topics)).catch(() => {}); }, []);

  const vars = { phone: site.phone, email: site.email, city: site.city, whatsapp: site.whatsapp };
  const hrefOf = (u = '') => {
    const x = fill(u, vars).trim();
    if (x === 'whatsapp') return whatsappLink(site.whatsapp, 'Hi Karigari! I have a question.');
    if (x.startsWith('tel:')) return `tel:${x.slice(4).replace(/[^\d+]/g, '')}`;
    return x;
  };
  const cards = (Array.isArray(c.cards) ? c.cards : PAGES.contact.defaults.cards).filter((x) => x.title);

  const submit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.phone && !/^\d{10}$/.test(data.phone)) return toast.error('Enter a valid 10-digit mobile number');
    setBusy(true);
    try { await api.post('/contact', data); setDone(true); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
    return undefined;
  };

  return (
    <div className="contact2 container">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: c.top.title }]} />
      <header className="ct-head">
        <div>
          <span className="hh-eyebrow">{c.top.eyebrow}</span>
          <h1>{c.top.title}</h1>
        </div>
        <p className="lead">{c.top.intro}{c.top.hours && <span className="ct-hours"><Icon name="clock" size={14} /> {c.top.hours}</span>}</p>
      </header>

      <div className="ct-cards">
        {cards.map((x, i) => {
          const href = hrefOf(x.url);
          const body = <><span className="ct-ic"><Icon name={x.icon || 'link'} size={18} /></span><span><strong>{x.title}</strong><em>{fill(x.text, vars)}</em></span><Icon name="arrowRight" size={16} className="ct-go" /></>;
          if (!href) return <div key={i} className="ct-card">{body}</div>;
          return href.startsWith('/') ? <Link key={i} to={href} className="ct-card">{body}</Link> : <a key={i} href={href} className="ct-card" target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer">{body}</a>;
        })}
      </div>

      <div className="ct-grid">
        <section className="ct-form">
          <h2>{c.top.formTitle}</h2>
          {c.top.formNote && <p className="muted">{c.top.formNote}</p>}
          {done ? (
            <div className="success-hero compact">
              <div className="success-icon"><Icon name="check" size={28} stroke={2.5} /></div>
              <h3>Thank you — we've received your message</h3>
              <p className="muted">Our team will get back to you by email or phone.</p>
              <button className="btn btn-outline btn-sm" onClick={() => setDone(false)}>Send another message</button>
            </div>
          ) : (
            <form className="stack" onSubmit={submit}>
              <div className="form-grid">
                <label className="field">Full name<input name="name" required defaultValue={user?.name || ''} autoComplete="name" /></label>
                <label className="field">Email<input name="email" type="email" required defaultValue={user?.email || ''} autoComplete="email" /></label>
                <label className="field"><span className="field-label">Mobile <span className="muted">(optional)</span></span><input name="phone" inputMode="numeric" maxLength={10} defaultValue={user?.phone || ''} autoComplete="tel-national" /></label>
                <label className="field">Topic<select name="topic" defaultValue="Order help">{topics.map((t) => <option key={t}>{t}</option>)}</select></label>
                <label className="field span-2"><span className="field-label">Order number <span className="muted">(if it's about an order)</span></span><input name="orderId" placeholder="e.g. #0084E510" /></label>
                <label className="field span-2">Message<textarea name="message" rows={5} required maxLength={2000} placeholder="How can we help?" /></label>
              </div>
              <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Sending…' : 'Send message'} <Icon name="arrowRight" size={16} /></button>
              <p className="muted small">By sending this form you agree to our <Link to="/privacy-policy">Privacy Policy</Link>.</p>
            </form>
          )}
        </section>
        <aside className="ct-side">
          {c.map?.address && (
            <div className="ct-box">
              <span className="ct-ic"><Icon name="pin" size={18} /></span>
              <strong>Studio</strong>
              <p>{c.map.address}</p>
              {c.map.embed && <a className="link-arrow" href={c.map.embed} target="_blank" rel="noreferrer">Open in Google Maps <Icon name="arrowRight" size={14} /></a>}
            </div>
          )}
          <div className="ct-box">
            <span className="ct-ic"><Icon name="help" size={18} /></span>
            <strong>Quick answers</strong>
            <p>Delivery times, returns, sizing and doorstep tailoring — most questions are answered in our FAQs.</p>
            <Link className="link-arrow" to="/faq">Read the FAQs <Icon name="arrowRight" size={14} /></Link>
          </div>
          <div className="ct-box dark">
            <span className="ct-ic"><Icon name="scissors" size={18} /></span>
            <strong>Want something stitched?</strong>
            <p>Book a tailor — we measure at home in {site.city} and deliver it back.</p>
            <Link className="btn btn-light btn-sm" to="/book">Book a tailor</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
