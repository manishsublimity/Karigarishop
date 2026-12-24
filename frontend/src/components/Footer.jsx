import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Icon from './Icon';
import { BrandMark } from './Logo';
import { useSite } from '../context/SiteContext';
import { useContent } from '../lib/content';
import { isProfileUrl } from '../lib/seoData';
import { fill } from '../lib/cms';

const DEFAULT_CONTACT = [
  { icon: 'phone', text: '{phone}', url: 'tel:{phone}' },
  { icon: 'mail', text: '{email}', url: 'mailto:{email}' },
  { icon: 'heart', text: 'Wishlist', url: '/wishlist' },
];

// Columns, links, socials and texts: Admin → Website → Header & footer → Footer.
const ext = (u = '') => /^(https?:|mailto:|tel:)/.test(u);
const L = ({ to, children, ...rest }) => (ext(to) ? <a href={to} target={/^https?:/.test(to) ? '_blank' : undefined} rel="noreferrer" {...rest}>{children}</a> : <Link to={to || '/'} {...rest}>{children}</Link>);

function Newsletter({ n }) {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/newsletter', { email });
      setDone(true);
      toast.success("You're on the list!");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container">
      <div className="newsletter reveal">
        <div>
          <span className="eyebrow">{n.eyebrow}</span>
          <h2>{n.title}{n.italic && <> <em>{n.italic}</em></>}</h2>
          <p className="muted">{n.text}</p>
        </div>
        {done ? (
          <p className="newsletter-done"><Icon name="check" /> Thank you — watch your inbox for our next drop.</p>
        ) : (
          <form className="newsletter-form" onSubmit={submit}>
            <Icon name="mail" />
            <input type="email" required placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email address" />
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Joining…' : 'Subscribe'}</button>
          </form>
        )}
      </div>
    </section>
  );
}

export default function Footer() {
  const site = useSite();
  const { c } = useContent('footer');
  const name = site.brand?.name || 'Karigari';
  const socials = (Array.isArray(c.socials) ? c.socials.map((x) => [x.platform, x.url]) : Object.entries(c.socials || {})).filter(([, u]) => isProfileUrl(u)); // a bare instagram.com is not a profile
  return (
    <footer className="site-footer">
      {c.newsletter?.show !== false && <Newsletter n={c.newsletter || {}} />}
      <div className="footer">
        <div className="container footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand"><BrandMark size={34} logo={c.logo} /></Link>
            <p>{fill(c.about, { city: site.city })}</p>
            {socials.length > 0 && (
              <div className="socials">
                {socials.map(([k, u], i) => <a key={k + i} href={u} target="_blank" rel="noreferrer" aria-label={k[0].toUpperCase() + k.slice(1)}><Icon name={k === 'website' ? 'globe' : k} size={18} /></a>)}
              </div>
            )}
          </div>
          {(c.columns || []).filter((col) => col.title).map((col, i) => (
            <nav key={col.title + i} aria-label={col.title}>
              <h2 className="footer-title">{col.title}</h2>
              {(col.links || []).filter((l) => l.label).map((l, j) => <L key={l.label + j} to={l.url}>{l.label}</L>)}
            </nav>
          ))}
          <div>
            <h2 className="footer-title">{c.contactTitle || 'Get in touch'}</h2>
            {(Array.isArray(c.contact) ? c.contact : DEFAULT_CONTACT).filter((x) => x.text).map((x, i) => {
              const vars = { phone: site.phone, email: site.email, whatsapp: site.whatsapp, city: site.city };
              const textOut = fill(x.text, vars);
              let href = fill(x.url || '', vars);
              if (href.startsWith('tel:')) href = `tel:${href.slice(4).replace(/[^\d+]/g, '')}`;
              if (x.icon === 'whatsapp' && /^\+?\d+$/.test(href.replace(/\s/g, ''))) href = `https://wa.me/${href.replace(/\D/g, '')}`;
              const inner = <><Icon name={x.icon || 'link'} size={16} /> {textOut}</>;
              if (!href) return <span key={i} className="footer-line">{inner}</span>;
              return <L key={i} to={href}>{inner}</L>;
            })}
          </div>
        </div>

        {c.wordmark !== false && <div className="footer-wordmark" aria-hidden="true">{name}</div>}

        <div className="container footer-bottom">
          <span>{fill(c.bottom, { year: new Date().getFullYear(), name, city: site.city })}</span>
          <nav className="legal-links" aria-label="Legal">
            {(c.legal || []).filter((l) => l.label).map((l, j) => <L key={l.label + j} to={l.url}>{l.label}</L>)}
          </nav>
        </div>
      </div>
    </footer>
  );
}
