import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PolicyLayout from '../components/PolicyLayout';
import { Accordion } from '../components/ui';
import Icon from '../components/Icon';
import Rich, { plain } from '../components/Rich';
import { useSite } from '../context/SiteContext';
import { useContent } from '../lib/content';
import { useSeo, faqLd, breadcrumbLd } from '../lib/seo';

// Questions are edited in Admin → Website → Pages → FAQs. They're also published as FAQPage
// structured data, so Google and AI assistants can quote the answers directly.
export default function Faq() {
  const site = useSite();
  const { c } = useContent('faq');
  const [q, setQ] = useState('');
  const all = (c.groups || []).filter((g) => g.title && g.items?.length);
  useSeo({
    title: `${c.top.title} — Karigari`,
    description: c.top.intro,
    path: '/faq',
    jsonLd: [faqLd(all.flatMap((g) => g.items).filter((i) => i.q && i.a).map((i) => ({ q: i.q, a: plain(i.a) }))), breadcrumbLd([{ label: 'Home', to: '/' }, { label: 'FAQs', to: '/faq' }])],
  }, [all.length, c.top.title]);

  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return all;
    return all.map((g) => ({ ...g, items: g.items.filter((i) => `${i.q} ${i.a}`.toLowerCase().includes(term)) })).filter((g) => g.items.length);
  }, [q, all]);

  return (
    <PolicyLayout title={c.top.title} eyebrow={c.top.eyebrow} intro={c.top.intro} updated={false}>
      <div className="faq-search">
        <Icon name="search" size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…" aria-label="Search FAQs" />
      </div>
      {groups.length ? (
        groups.map((g) => (
          <section key={g.title} className="policy-section">
            <h2>{g.title}</h2>
            <div className="faq-list">
              {g.items.map((i) => (
                <Accordion key={i.q} title={i.q}><Rich text={i.a} /></Accordion>
              ))}
            </div>
          </section>
        ))
      ) : (
        <p className="muted">No questions match “{q}”. Try another word, or <Link to="/contact">ask us directly</Link>.</p>
      )}
      <p className="muted small">Can't find your answer? Call <a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`}>{site.phone}</a> or email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
    </PolicyLayout>
  );
}
