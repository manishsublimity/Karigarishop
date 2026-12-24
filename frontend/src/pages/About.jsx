import Icon from '../components/Icon';
import { useSite } from '../context/SiteContext';
import { CraftBand, Head, SmartLink } from '../components/home/Sections';
import { useSeo, breadcrumbLd } from '../lib/seo';
import { useContent } from '../lib/content';
import { fill } from '../lib/cms';
import '../home.css';

// Words & photos come from Admin → Website → Pages → About us (defaults in lib/cms.js).
const VALUE_ICONS = ['scissors', 'needle', 'measure', 'shield', 'sparkle', 'heart'];
const T = ({ s }) => <>{s.title}{s.italic ? <> <em>{s.italic}</em></> : null}</>;

export default function About() {
  const site = useSite();
  const { c } = useContent('about');
  const v = { city: site.city };
  useSeo({
    title: 'Our story — Karigari, tailoring & ready-to-wear in Jaipur',
    description: `Karigari designs and tailors clothing for men, women and kids in ${site.city}: ready-to-wear collections, made-to-measure outfits, wedding wardrobes and doorstep tailoring.`,
    path: '/about',
    jsonLd: [breadcrumbLd([{ label: 'Home', to: '/' }, { label: 'About', to: '/about' }])],
  });
  const { hero, ways, journey, values, quote } = c;
  const img = hero.images || [];

  return (
    <div className="about2">
      <section className="ab-hero container">
        <div className="ab-copy">
          <span className="hh-eyebrow">{hero.eyebrow}</span>
          <h1>{hero.title}{hero.italic && <><br /><em>{hero.italic}</em></>}</h1>
          <p className="lead">{fill(hero.text, v)}</p>
          <div className="row gap">
            {hero.btn1?.label && <SmartLink to={hero.btn1.url} className="btn btn-primary">{hero.btn1.label}</SmartLink>}
            {hero.btn2?.label && <SmartLink to={hero.btn2.url} className="btn btn-outline"><Icon name="scissors" size={16} /> {hero.btn2.label}</SmartLink>}
          </div>
        </div>
        <div className="ab-mosaic" aria-hidden="true">
          {img[0] && <img className="m1" src={img[0]} alt="" />}
          {img[1] && <img className="m2" src={img[1]} alt="" />}
          {img[2] && <img className="m3" src={img[2]} alt="" />}
          {hero.badgeTop && <span className="ab-badge"><strong>{hero.badgeTop}</strong><em>{hero.badgeBottom}</em></span>}
        </div>
      </section>

      {ways.cards?.length > 0 && (
        <section className="hs container">
          <Head eyebrow={ways.eyebrow} title={<T s={ways} />} />
          <div className="ab-two">
            {ways.cards.map((w, i) => (
              <SmartLink key={w.title + i} to={w.url} className={`ab-way reveal ${i % 2 ? 'dark' : ''}`} style={i ? { '--d': '100ms' } : undefined}>
                {w.image && <img src={w.image} alt="" loading="lazy" />}
                <span><small>{w.small}</small><strong>{w.title}</strong><em>{fill(w.text, v)}</em></span>
              </SmartLink>
            ))}
          </div>
        </section>
      )}

      {journey.steps?.length > 0 && (
        <section className="hs container">
          <Head eyebrow={journey.eyebrow} title={<T s={journey} />} />
          <ol className="ab-journey">
            {journey.steps.map((j, i) => (
              <li key={j.title + i} className="reveal" style={{ '--d': `${i * 80}ms` }}>
                {j.image && <img src={j.image} alt="" loading="lazy" />}
                <span className="ab-j-n">{String(i + 1).padStart(2, '0')}</span>
                <strong>{j.title}</strong>
                <p>{j.text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {c.craft?.show !== false && <CraftBand />}

      {values.items?.length > 0 && (
        <section className="hs container">
          <Head eyebrow={values.eyebrow} title={<T s={values} />} />
          <div className="ab-values">
            {values.items.map((x, i) => (
              <div key={x.title + i} className="ab-value reveal" style={{ '--d': `${i * 90}ms` }}>
                <span className="ab-value-ic"><Icon name={VALUE_ICONS[i] || 'check'} size={22} /></span>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {quote.text && (
        <section className="ab-quote">
          <div className="container">
            <p className="reveal">{quote.text}</p>
            {quote.by && <span>{quote.by}</span>}
            <div className="row gap center-row">
              {quote.btn1?.label && <SmartLink to={quote.btn1.url} className="btn btn-light">{quote.btn1.label}</SmartLink>}
              {quote.btn2?.label && <SmartLink to={quote.btn2.url} className="btn btn-ghost-light">{quote.btn2.label}</SmartLink>}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
