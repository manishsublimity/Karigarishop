// "Try the Look." — the runway section, exactly as in the original export (markup, images, data,
// styles and vanilla-JS <runway-section> element are generated into src/tryTheLook/).
// React only places the markup; the custom element runs everything itself.
// From Admin → Website → Pages → Home page → Banner: the kicker, title, text, two buttons
// and the looks themselves (model photo + the catalogue products pinned on it).
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import sectionHtml from '../../tryTheLook/section.html?raw';
import '../../tryTheLook/styles.css';
import '../../tryTheLook/overrides.css';
import '../../tryTheLook/element.js';
import { buildLooks } from '../../tryTheLook/looks';
import { useContent } from '../../lib/content';
import { fill } from '../../lib/cms';
import { useSite } from '../../context/SiteContext';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (u = '') => (/^(\/(?!\/)|https?:\/\/)/.test(u) ? u : '/');

export default function TryTheLook() {
  const navigate = useNavigate();
  const { c, ready } = useContent('home');
  const h = c.hero;
  const { city } = useSite();
  const looks = h.looks || [];
  const ids = [...new Set(looks.flatMap((L) => (L.pieces || []).map((p) => p.product)).filter(Boolean))].join(',');
  const [byId, setById] = useState(null);

  useEffect(() => {
    if (!ready) return;
    if (!ids) { setById({}); return; }
    api.get('/products', { params: { ids, limit: 48 } })
      .then((r) => setById(Object.fromEntries(r.data.products.map((p) => [p._id, p]))))
      .catch(() => setById({}));
  }, [ready, ids]);

  const html = useMemo(() => {
    if (!byId) return '';
    let out = looks.length ? buildLooks(sectionHtml, looks, byId) : sectionHtml;
    out = out.replace(/(<span class="ttl-kicker"><span class="dot"><\/span>)[^<]*(<\/span>)/, `$1 ${esc(fill(h.eyebrow, { city }))}$2`);
    out = out.replace(/<h1 class="rw__title">[\s\S]*?<\/h1>/, `<h1 class="rw__title">${esc(h.title)}${h.italic ? ` <em>${esc(h.italic)}</em>` : ''}</h1>`);
    out = out.replace(/(<p class="rw__sub">)[^<]*(<\/p>)/, `$1${esc(h.sub)}$2`);
    // first button: text + arrow; second: scissors + text
    out = out.replace(/<a href="[^"]*" data-spa class="btn btn-primary">[^<]*(<svg[\s\S]*?<\/svg>)<\/a>/, (m, svg) => (h.btn1?.label ? `<a href="${esc(safeUrl(h.btn1.url))}" data-spa class="btn btn-primary">${esc(h.btn1.label)} ${svg}</a>` : ''));
    out = out.replace(/<a href="[^"]*" data-spa class="btn btn-outline">(<svg[\s\S]*?<\/svg>)[^<]*<\/a>/, (m, svg) => (h.btn2?.label ? `<a href="${esc(safeUrl(h.btn2.url))}" data-spa class="btn btn-outline">${svg} ${esc(h.btn2.label)}</a>` : ''));
    return out;
  }, [byId, JSON.stringify(looks), h.eyebrow, city, h.title, h.italic, h.sub, h.btn1?.label, h.btn1?.url, h.btn2?.label, h.btn2?.url]); // eslint-disable-line react-hooks/exhaustive-deps

  // An open look is its own step in the browser history: Back (or the phone's back gesture) closes it,
  // and coming back from a product page shows the same look again.
  const { state } = useLocation();
  const look = state?.look ?? null;
  const lookRef = useRef(look);
  lookRef.current = look;
  const hostRef = useRef(null);

  useEffect(() => {
    const el = hostRef.current?.querySelector('runway-section');
    if (!el) return undefined;
    const onOpen = (e) => { if (lookRef.current !== e.detail) navigate('.', { state: { look: e.detail }, replace: lookRef.current !== null }); };
    const onClose = () => { if (lookRef.current !== null) navigate(-1); };
    const onKey = (e) => { if (e.key === 'Escape') el.closeZoom?.(); };
    el.addEventListener('rw:open', onOpen);
    el.addEventListener('rw:close', onClose);
    document.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('rw:open', onOpen);
      el.removeEventListener('rw:close', onClose);
      document.removeEventListener('keydown', onKey);
    };
  }, [html]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = hostRef.current?.querySelector('runway-section');
    if (!el?.openLook) return;
    if (look === null) el.closeZoom();
    else el.openLook(look);
  }, [look, html]);

  // links inside the runway are plain <a data-spa> — route them in-app instead of reloading the page
  const onClick = (e) => {
    const a = e.target.closest('a[data-spa]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const href = a.getAttribute('href');
    if (/^https?:\/\//.test(href)) return;
    e.preventDefault();
    navigate(href);
  };
  if (h.show === false) return null;
  // wait for saved content + products before mounting, so the custom element starts with the final looks
  if (!html) return <div className="ttl-host" style={{ minHeight: 'calc(100svh - 130px)' }} />;
  return <div className="ttl-host" ref={hostRef} key={html.length} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
