import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { POLICY, POLICY_PAGES } from '../lib/policies';
import { useSite } from '../context/SiteContext';
import { Breadcrumbs } from './ui';
import Icon from './Icon';

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/**
 * Shared layout for policy / help pages.
 * `sections`: [{ title, body }] — rendered with anchors and an "On this page" index.
 */
export default function PolicyLayout({ eyebrow = 'Help & policies', title, intro, sections = [], children, updated = true, updatedText }) {
  const site = useSite();
  const [current, setCurrent] = useState(sections[0] ? slug(sections[0].title) : '');
  const sectionKey = sections.map((x) => x.title).join('|');

  // Highlight the section currently in view in the "On this page" list.
  useEffect(() => {
    if (!sections.length) return undefined;
    const onScroll = () => {
      let id = slug(sections[0].title);
      sections.forEach((s) => {
        const el = document.getElementById(slug(s.title));
        if (el && el.getBoundingClientRect().top < 160) id = slug(s.title);
      });
      setCurrent(id);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [sectionKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="policy">
      <header className="policy-hero">
        <div className="container">
          <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: title }]} />
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          {intro && <p className="lead">{intro}</p>}
          {updated && <span className="policy-updated"><Icon name="clock" size={14} /> Last updated {updatedText || POLICY.lastUpdated}</span>}
        </div>
      </header>

      <div className="container policy-grid">
        <aside className="policy-nav" aria-label="Help & policies">
          <span className="policy-nav-label">Help & policies</span>
          {POLICY_PAGES.map((p) => (
            <NavLink key={p.to} to={p.to}>{p.label}</NavLink>
          ))}
          <div className="policy-help">
            <strong>Still need help?</strong>
            <span className="muted small">Our team is happy to assist.</span>
            <a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`}><Icon name="phone" size={15} /> {site.phone}</a>
            <a href={`mailto:${site.email}`}><Icon name="mail" size={15} /> {site.email}</a>
          </div>
        </aside>

        <article className="policy-body">
          {sections.length > 1 && (
            <nav className="policy-toc" aria-label="On this page">
              <span>On this page</span>
              {sections.map((s) => (
                <a key={s.title} href={`#${slug(s.title)}`} className={current === slug(s.title) ? 'active' : ''}>{s.title}</a>
              ))}
            </nav>
          )}
          {sections.map((s) => (
            <section key={s.title} id={slug(s.title)} className="policy-section">
              <h2>{s.title}</h2>
              {s.body}
            </section>
          ))}
          {children}
          <div className="policy-cta">
            <span>Have a question about this policy?</span>
            <Link to="/contact" className="btn btn-outline btn-sm">Contact us <Icon name="arrowRight" size={15} /></Link>
          </div>
        </article>
      </div>
    </div>
  );
}
