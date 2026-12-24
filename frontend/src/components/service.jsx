import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api/client';
import { useSite, whatsappLink } from '../context/SiteContext';
import Icon from './Icon';
import { Modal } from './ui';
import { useContent } from '../lib/content';

/* ---------------------------------------------------------------------------
   Pincode checker — tells the visitor straight away whether we come to them.
--------------------------------------------------------------------------- */
export function PincodeChecker({ dark = false, compact = false }) {
  const site = useSite();
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [state, setState] = useState(null); // { serviceable, area } | { error }
  const [busy, setBusy] = useState(false);

  const check = async (e) => {
    e?.preventDefault();
    if (!/^\d{6}$/.test(pin)) return setState({ error: 'Enter a 6-digit pincode' });
    setBusy(true);
    try {
      const { data } = await api.get(`/site/pincode/${pin}`);
      setState(data);
    } catch (err) {
      setState({ error: errMsg(err) });
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className={`pin-check ${dark ? 'dark' : ''} ${compact ? 'compact' : ''}`}>
      <form onSubmit={check} className="pin-form">
        <Icon name="pin" size={18} />
        <input
          inputMode="numeric"
          maxLength={6}
          value={pin}
          onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setState(null); }}
          placeholder={`Your ${site.city} pincode`}
          aria-label="Pincode"
        />
        <button className="btn btn-sm" disabled={busy}>{busy ? '…' : 'Check'}</button>
      </form>
      <div className="pin-result" aria-live="polite">
        {state?.error && <span className="pin-bad">{state.error}</span>}
        {state && !state.error && state.serviceable && (
          <span className="pin-good">
            <Icon name="check" size={16} stroke={2.4} /> We visit <strong>{state.area || pin}</strong>.{' '}
            <button type="button" className="link-u" onClick={() => navigate(`/book?pincode=${pin}`)}>Book a visit →</button>
          </span>
        )}
        {state && !state.error && !state.serviceable && (
          <span className="pin-bad">
            Not in our service area yet.{' '}
            <a className="link-u" href={whatsappLink(site.whatsapp, `Hi! Do you serve pincode ${pin}?`)} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Testimonials — one sliding strip with video stories and written reviews.
   Demo entries ("isSample") are never shown on the live site; in development
   they appear with a "Demo" label so the layout can be previewed.
--------------------------------------------------------------------------- */
const ytId = (url = '') => /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(url)?.[1];

function Stars({ n = 5 }) {
  return (
    <span className="stars" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => <Icon key={i} name="star" size={14} fill={i < n ? 'currentColor' : 'none'} />)}
    </span>
  );
}

export function VideoPlayer({ video }) {
  if (!video?.url) return null;
  const id = video.kind === 'youtube' ? ytId(video.url) : null;
  if (id) {
    return (
      <div className="video-frame">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title="Video"
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return (
    <div className="video-frame">
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <video src={video.url} controls autoPlay playsInline />
    </div>
  );
}

export function videoPoster(t) {
  if (t.photo?.url) return t.photo.url;
  const id = t.video?.kind === 'youtube' ? ytId(t.video.url) : null;
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

// demo entries are dev-only (never served in production), so no badge on the storefront
const DemoTag = () => null;

function VideoCard({ t, onPlay }) {
  const poster = videoPoster(t);
  return (
    <button className="testi-video" onClick={() => onPlay(t)} aria-label={`Play video testimonial from ${t.name}`}>
      {t.video?.kind === 'file' && <video className="testi-video-prev" src={`${t.video.url}#t=0.5`} muted loop playsInline preload="metadata" onMouseEnter={(e) => e.currentTarget.play().catch(() => {})} onMouseLeave={(e) => e.currentTarget.pause()} />}
      {t.video?.kind !== 'file' && (poster ? <img src={poster} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} /> : <span className="testi-video-blank" />)}
      <span className="play"><Icon name="play" size={22} fill="currentColor" /></span>
      <span className="testi-video-meta">
        {t.text && <span className="tv-quote">{t.text}</span>}
        <Stars n={t.rating} />
        <strong>{t.name}</strong>
        {t.location && <span>{t.location}</span>}
      </span>
      {t.isSample && <DemoTag />}
    </button>
  );
}

function TextCard({ t }) {
  return (
    <figure className="testi-card">
      <span className="testi-quote" aria-hidden="true">“</span>
      <Stars n={t.rating} />
      <blockquote>{t.text}</blockquote>
      <figcaption>
        <span className="testi-avatar">{t.photo?.url ? <img src={t.photo.url} alt="" /> : t.name[0]}</span>
        <span><strong>{t.name}</strong>{t.location && <span className="muted small">{t.location}</span>}</span>
        {t.isSample && <DemoTag />}
      </figcaption>
    </figure>
  );
}

/** Horizontal strip that slides one card every few seconds (pauses on hover / touch, loops back). */
function AutoSlide({ className, children, every = 3200 }) {
  const ref = useRef();
  const hold = useRef(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || hold.current || document.hidden) return;
      const card = el.firstElementChild;
      const step = card ? card.getBoundingClientRect().width + 12 : el.clientWidth / 2;
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
      el.scrollTo({ left: end ? 0 : el.scrollLeft + step, behavior: 'smooth' });
    }, every);
    return () => clearInterval(id);
  }, [every]);
  const step = (dir) => {
    const el = ref.current;
    if (!el) return;
    const card = el.firstElementChild;
    const w = card ? card.getBoundingClientRect().width + 12 : el.clientWidth / 2;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    const atStart = el.scrollLeft <= 4;
    if (dir > 0 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && atStart) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    else el.scrollBy({ left: dir * w, behavior: 'smooth' });
  };
  return (
    <div className="aslide" onMouseEnter={() => { hold.current = true; }} onMouseLeave={() => { hold.current = false; }} onTouchStart={() => { hold.current = true; }}>
      <div ref={ref} className={className}>{children}</div>
      <button type="button" className="aslide-btn prev" onClick={() => step(-1)} aria-label="Previous video"><Icon name="arrowLeft" size={18} /></button>
      <button type="button" className="aslide-btn next" onClick={() => step(1)} aria-label="Next video"><Icon name="arrowRight" size={18} /></button>
    </div>
  );
}

export function Testimonials({ layout = 'slider', showAllLink = true, empty = null }) {
  const head = useContent('home').c.testimonials;
  const [list, setList] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [q, setQ] = useState(0);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    api.get('/testimonials')
      .then((r) => setList(import.meta.env.DEV ? r.data : r.data.filter((t) => !t.isSample)))
      .catch(() => setList([]));
  }, []);

  const videos = (list || []).filter((t) => t.type === 'video' && t.video?.url);
  const texts = (list || []).filter((t) => t.type !== 'video');

  // rotate the written quote every 6s (paused on hover / reduced motion)
  useEffect(() => {
    if (texts.length < 2 || hold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setTimeout(() => setQ((x) => (x + 2) % texts.length), 5500);
    return () => clearTimeout(t);
  }, [q, hold, texts.length]);

  if (!list) return null;
  if (!list.length) return empty;
  if (layout === 'slider' && head.show === false) return null;
  const H = layout === 'slider' ? 'h2' : 'h1'; // on its own page this is the page title
  const heading = <H id="testi-title">{head.title}{head.italic ? <> <em>{head.italic}</em></> : null}</H>;

  const modal = (
    <Modal open={Boolean(playing)} onClose={() => setPlaying(null)} title={playing ? `${playing.name}${playing.location ? ` · ${playing.location}` : ''}` : ''}>
      {playing && <VideoPlayer video={playing.video} />}
      {playing?.text && <p className="muted mt">{playing.text}</p>}
    </Modal>
  );

  if (layout !== 'slider') {
    return (
      <section className="section testi" aria-labelledby="testi-title">
        <div className="container">
          <div className="hh"><div><span className="hh-eyebrow">{head.eyebrow}</span>{heading}</div></div>
          {videos.length > 0 && <div className="tg-videos page">{videos.map((t) => <VideoCard key={t._id} t={t} onPlay={setPlaying} />)}</div>}
          <div className="testi-grid">{texts.map((t) => <TextCard key={t._id} t={t} />)}</div>
        </div>
        {modal}
      </section>
    );
  }

  const cur = texts[q % Math.max(1, texts.length)];
  return (
    <section className="hs testi" aria-labelledby="testi-title">
      <div className="container tg">
        <div className="tg-left" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
          <div className="hh reveal">
            <div>
              <span className="hh-eyebrow">{head.eyebrow}</span>
              {heading}
            </div>
          </div>
          <div className="tg-pair" key={q}>
            {[cur, texts.length > 1 ? texts[(q + 1) % texts.length] : null].filter(Boolean).map((t) => (
              <figure className="tg-quote" key={t._id}>
                <span className="tg-mark" aria-hidden="true">“</span>
                <Stars n={t.rating} />
                <blockquote>{t.text}</blockquote>
                <figcaption>
                  <span className="testi-avatar">{t.photo?.url ? <img src={t.photo.url} alt="" /> : t.name[0]}</span>
                  <span><strong>{t.name}</strong>{t.location && <span className="muted small">{t.location}</span>}</span>
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="tg-nav">
            {texts.length > 1 && (
              <>
                <button className="icon-btn bordered" onClick={() => setQ((x) => (x - 2 + texts.length * 2) % texts.length)} aria-label="Previous review"><Icon name="arrowLeft" size={18} /></button>
                <span className="tg-dots">{texts.map((t, i) => <button key={t._id} className={i === q ? 'on' : ''} onClick={() => setQ(i)} aria-label={`Review ${i + 1}`} />)}</span>
                <button className="icon-btn bordered" onClick={() => setQ((x) => (x + 2) % texts.length)} aria-label="Next review"><Icon name="arrowRight" size={18} /></button>
              </>
            )}
            {showAllLink && <Link to="/testimonials" className="link-arrow">All stories <Icon name="arrowRight" size={16} /></Link>}
          </div>
        </div>
        {videos.length > 0 && (
          <div className="tg-right">
            <span className="tg-label"><Icon name="video" size={15} /> {head.videoLabel}</span>
            <AutoSlide className="tg-videos">{videos.map((t) => <VideoCard key={t._id} t={t} onPlay={setPlaying} />)}</AutoSlide>
          </div>
        )}
      </div>
      {modal}
    </section>
  );
}