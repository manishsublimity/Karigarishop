// Shared building blocks for every admin page — one look, one behaviour.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api, { errMsg } from '../api/client';
import Icon from '../components/Icon';

export const PALETTE = ['#b4532a', '#8a8a94', '#13795b', '#2054c9', '#a15c07', '#6d3fc0', '#be185d', '#0e7490', '#77777f', '#d4a373'];
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtShort = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
export const ago = (d) => {
  if (!d) return '—';
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(d);
};
export const plural = (n, w, p = `${w}s`) => `${n} ${n === 1 ? w : p}`;

/* ---------- page header ---------- */
export function PageHead({ title, sub, actions, tag, back }) {
  return (
    <div className="adm-head">
      <div>
        {back && <Link to={back.to} className="alink small row" style={{ gap: 4, marginBottom: 6 }}><Icon name="arrowLeft" size={14} /> {back.label}</Link>}
        <h1>{title}{tag != null && <span className="adm-tag">{tag}</span>}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {actions && <div className="adm-head-actions">{actions}</div>}
    </div>
  );
}

/* ---------- card ---------- */
export function Card({ title, sub, icon, actions, children, pad = true, className = '', id }) {
  return (
    <section className={`ac ${className}`} id={id}>
      {(title || actions) && (
        <div className="ac-head">
          <div>
            {title && <h3>{icon && <Icon name={icon} size={16} />}{title}</h3>}
            {sub && <p>{sub}</p>}
          </div>
          {actions && <div className="row">{actions}</div>}
        </div>
      )}
      {pad ? <div className="ac-body">{children}</div> : children}
    </section>
  );
}

/* ---------- stat tile ---------- */
export function Stat({ icon, label, value, sub, tone = '', to, alert, spark }) {
  const body = (
    <>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-ic"><Icon name={icon} size={17} /></span>
      </div>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
      {spark && <Spark data={spark} />}
    </>
  );
  const cls = `stat ${tone ? `tone-${tone}` : ''} ${alert ? 'alert' : ''}`;
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Tiny area sparkline (pure SVG, no axes). */
export function Spark({ data = [], color = '#b4532a' }) {
  if (data.length < 2 || data.every((v) => !v)) return null;
  const max = Math.max(...data, 1);
  const w = 100; const h = 30;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - (v / max) * (h - 4) - 2]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={color} opacity=".09" />
      <path d={line} fill="none" stroke={color} strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------- badge ---------- */
const TONES = {
  // orders
  Pending: 'amber', Processing: 'blue', Shipped: 'violet', Delivered: 'green', Cancelled: 'red', Returned: 'dark',
  // returns
  Requested: 'amber', Approved: 'blue', 'Picked up': 'violet', Refunded: 'green', Exchanged: 'green', Rejected: 'red',
  // bookings
  New: 'accent', Confirmed: 'blue', Assigned: 'blue', 'Measurement & pickup': 'violet', 'In stitching': 'violet', 'Trial & quality check': 'violet', Packed: 'blue', 'Out for delivery': 'amber',
  // reviews / generic
  Hidden: 'red', Active: 'green', Inactive: 'red', Contacted: 'blue', Scheduled: 'violet', Completed: 'green', Closed: '',
};
export function Badge({ children, tone, plain }) {
  return <span className={`badge ${tone ?? TONES[children] ?? ''} ${plain ? 'plain' : ''}`}>{children}</span>;
}

/* ---------- tabs ---------- */
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="atabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} className={value === t.key ? 'on' : ''} onClick={() => onChange(t.key)}>
          {t.icon && <Icon name={t.icon} size={14} />}{t.label}{t.count != null && <em>{t.count}</em>}
        </button>
      ))}
    </div>
  );
}

export function Seg({ options, value, onChange }) {
  return (
    <div className="seg2">
      {options.map((o) => <button key={o.value} type="button" className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}
    </div>
  );
}

/* ---------- form bits ---------- */
export function Field({ label, optional, help, error, children, className = '', count, max }) {
  return (
    <label className={`fld ${className}`}>
      {label && <span>{label}{optional && <em>(optional)</em>}</span>}
      {children}
      {(help || max) && (
        <span className="row-between" style={{ gap: 6 }}>
          {help ? <span className="fld-help">{help}</span> : <span />}
          {max && <span className={`count-hint ${count > max ? 'over' : ''}`}>{count || 0}/{max}</span>}
        </span>
      )}
      {error && <span className="fld-err">{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }) {
  return (
    <label className="tgl">
      <input type="checkbox" checked={Boolean(checked)} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="tgl-ui" />
      {(label || hint) && <span className="tgl-text">{label}{hint && <em>{hint}</em>}</span>}
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search…', onSubmit }) {
  return (
    <form className="search-in grow" onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>
      <Icon name="search" size={15} />
      <input className="fi" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </form>
  );
}

/** Debounced value — for search boxes that query as you type. */
export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function HelpBox({ children, tone = '', icon = 'info' }) {
  return <div className={`help-box ${tone}`}><Icon name={icon} size={17} /><div>{children}</div></div>;
}

export function Empty({ icon = 'inbox', title, text, action }) {
  return (
    <div className="t-empty">
      <Icon name={icon} size={34} />
      {title && <strong>{title}</strong>}
      {text && <p>{text}</p>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}

export function Stars({ value = 0 }) {
  return <span className="stars" aria-label={`${value} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= Math.round(value) ? '' : 'off'}>★</span>)}</span>;
}

export function Pager({ page, pages, total, onChange, label = 'items' }) {
  if (!pages || pages <= 1) return total != null ? <div className="pager"><span>{plural(total, label.replace(/s$/, ''), label)}</span></div> : null;
  return (
    <div className="pager">
      <span>{plural(total, label.replace(/s$/, ''), label)} · page {page} of {pages}</span>
      <div className="row">
        <button className="ab ab-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon name="arrowLeft" size={14} /> Prev</button>
        <button className="ab ab-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next <Icon name="arrowRight" size={14} /></button>
      </div>
    </div>
  );
}

/* ---------- overlays ---------- */
function useEsc(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const k = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
}

export function Drawer({ open, onClose, title, children, footer, wide, actions }) {
  useEsc(open, onClose);
  return (
    <>
      <div className={`adm-scrim ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`adm-drawer ${wide ? 'wide' : ''} ${open ? 'open' : ''}`} aria-hidden={!open} role="dialog" aria-label={typeof title === 'string' ? title : 'Details'}>
        <div className="adm-drawer-head">
          <h3>{title}</h3>
          {actions}
          <button className="ab ab-ghost ab-icon" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>
        {open && <div className="adm-drawer-body">{children}</div>}
        {open && footer && <div className="adm-drawer-foot">{footer}</div>}
      </aside>
    </>
  );
}

export function Dialog({ open, onClose, title, children, footer, wide, onSubmit }) {
  useEsc(open, onClose);
  if (!open) return null;
  const Body = onSubmit ? 'form' : 'div';
  return (
    <div className="adm-modal-wrap" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <Body className={`adm-modal ${wide ? 'wide' : ''}`} onSubmit={onSubmit ? (e) => { e.preventDefault(); onSubmit(e); } : undefined}>
        <div className="adm-modal-head">
          <h3>{title}</h3>
          <button type="button" className="ab ab-ghost ab-icon" onClick={onClose} aria-label="Close"><Icon name="close" size={18} /></button>
        </div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </Body>
    </div>
  );
}

/* ---------- media ---------- */
/** Upload one file to the media library → { url, public_id, kind }. */
export async function uploadFile(file, onProgress) {
  const fd = new FormData();
  fd.append('file', file);
  const { data } = await api.post('/admin/media', fd, { onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)) });
  return data;
}

/**
 * Image (or video) picker: click / drop to upload, shows a preview, can be removed.
 * value = { url, public_id } | string url ; onChange receives { url, public_id } or null.
 */
export function MediaPicker({ value, onChange, accept = 'image', label = 'Upload image', contain, large, hint }) {
  const input = useRef();
  const [busy, setBusy] = useState(null);
  const url = typeof value === 'string' ? value : value?.url;
  const isVideo = accept === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(url || '');
  const pick = async (file) => {
    if (!file) return;
    const okType = accept === 'video' ? file.type.startsWith('video/') : accept === 'any' ? true : file.type.startsWith('image/');
    if (!okType) return toast.error(accept === 'video' ? 'Choose a video file' : 'Choose an image file');
    setBusy(0);
    try {
      const data = await uploadFile(file, setBusy);
      onChange({ url: data.url, public_id: data.public_id });
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(null);
    }
    return undefined;
  };
  return (
    <div className={`mp ${large ? 'lg' : ''}`}>
      <div
        className={`mp-box ${url ? 'filled' : ''} ${contain ? 'contain' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => input.current.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
        aria-label={label}
      >
        {url ? (isVideo ? <video src={url} muted /> : <img src={url} alt="" />) : <span className="row" style={{ flexDirection: 'column', gap: 4 }}><Icon name={accept === 'video' ? 'video' : 'image'} size={22} /><span className="small">Upload</span></span>}
        {busy !== null && <span className="mp-busy">{busy < 100 ? `${busy}%` : 'Saving…'}</span>}
        <input ref={input} type="file" hidden accept={accept === 'video' ? 'video/mp4,video/webm,video/quicktime' : accept === 'any' ? 'image/*,video/*' : 'image/*'} onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} />
      </div>
      {!large && (
        <div className="mp-side">
          <button type="button" className="ab ab-sm" onClick={() => input.current.click()}><Icon name="upload" size={14} /> {url ? 'Replace' : label}</button>
          {url && <button type="button" className="ab ab-sm ab-ghost ab-danger" onClick={() => onChange(null)}><Icon name="trash" size={14} /> Remove</button>}
          {hint && <span className="fld-help">{hint}</span>}
        </div>
      )}
    </div>
  );
}

/* ---------- charts ---------- */
const tip = { borderRadius: 10, border: '1px solid var(--a-line)', boxShadow: '0 8px 24px rgba(20,20,30,.08)', fontFamily: 'DM Sans', fontSize: 12.5 };
export const chartTooltip = tip;

/** Donut + legend with % — for "share of" data (orders by status, bookings by stage…). */
export function Donut({ data, nameKey = 'name', valueKey = 'value', centerLabel, colors = PALETTE, format = (v) => v }) {
  const total = data.reduce((a, d) => a + (d[valueKey] || 0), 0);
  if (!total) return <Empty icon="chart" title="Nothing yet" text="This fills in as data comes in." />;
  return (
    <div className="donut-wrap">
      <div className="donut-center">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius={58} outerRadius={84} paddingAngle={2} stroke="none" isAnimationActive>
              {data.map((d, i) => <Cell key={d[nameKey]} fill={d.color || colors[i % colors.length]} />)}
            </Pie>
            <Tooltip contentStyle={tip} formatter={(v, n) => [format(v), n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="dc-label"><div><strong>{format(total)}</strong><span>{centerLabel}</span></div></div>
      </div>
      <div className="chart-legend">
        {data.map((d, i) => (
          <div key={d[nameKey]} className="legend-row">
            <i style={{ background: d.color || colors[i % colors.length] }} />
            <span>{d[nameKey]}</span>
            <span>{format(d[valueKey])}</span>
            <span>{Math.round((d[valueKey] / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Circular progress ring. */
export function Ring({ value, max, label, color = '#b4532a', size = 92, display }) {
  const r = (size - 12) / 2;
  const c = 2 * Math.PI * r;
  const pct = max ? Math.min(1, value / max) : 0;
  return (
    <div className="ring">
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--a-line-2)" strokeWidth="10" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${c * pct} ${c}`} style={{ transition: 'stroke-dasharray .9s cubic-bezier(.22,1,.36,1)' }} />
        </svg>
        <strong style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center' }}>{display ?? `${Math.round(pct * 100)}%`}</strong>
      </div>
      <span>{label}</span>
    </div>
  );
}

/** Horizontal bars with labels. */
export function Bars({ data, labelKey = 'label', valueKey = 'value', format = (v) => v, color }) {
  const max = Math.max(...data.map((d) => d[valueKey]), 1);
  if (!data.length) return <Empty icon="chart" title="Nothing yet" />;
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div key={d[labelKey]} className="bar-row">
          <span title={d[labelKey]} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{d[labelKey]}</span>
          <span className="bar-track"><span style={{ width: `${(d[valueKey] / max) * 100}%`, background: color || PALETTE[i % PALETTE.length] }} /></span>
          <b>{format(d[valueKey])}</b>
        </div>
      ))}
    </div>
  );
}

/** Row selection for tables with bulk actions. */
export function useSelection(rows) {
  const [sel, setSel] = useState(new Set());
  const ids = (rows || []).map((r) => r._id);
  const all = ids.length > 0 && ids.every((id) => sel.has(id));
  return {
    sel,
    count: sel.size,
    has: (id) => sel.has(id),
    toggle: (id) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }),
    toggleAll: () => setSel(all ? new Set() : new Set(ids)),
    all,
    some: sel.size > 0 && !all,
    clear: () => setSel(new Set()),
    list: () => [...sel],
  };
}

/** Checkbox with an "indeterminate" state for "select all". */
export function Check({ checked, indeterminate, onChange, label }) {
  const ref = useRef();
  useEffect(() => { if (ref.current) ref.current.indeterminate = Boolean(indeterminate); }, [indeterminate]);
  return <input ref={ref} type="checkbox" className="chk" checked={checked} onChange={onChange} aria-label={label} onClick={(e) => e.stopPropagation()} />;
}

/** Google search-result preview for SEO fields. */
export function SerpPreview({ title, description, path = '/' }) {
  const host = window.location.host;
  return (
    <div className="serp" aria-label="Google preview">
      <div className="serp-url"><i>K</i><span>{host}<span className="muted"> › {path.replace(/^\//, '').split('/').filter(Boolean).join(' › ') || ''}</span></span></div>
      <div className="serp-title">{(title || 'Page title').slice(0, 65)}{(title || '').length > 65 ? '…' : ''}</div>
      <div className="serp-desc">{(description || 'Add a description — 1–2 sentences that make people want to click.').slice(0, 160)}{(description || '').length > 160 ? '…' : ''}</div>
    </div>
  );
}

/** SEO fields block (title, description, keywords, share image, noindex) + preview. */
export function SeoFields({ value = {}, onChange, path, fallbackTitle, fallbackDescription, showImage = true, showNoindex = true }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e });
  return (
    <div className="stack">
      <SerpPreview title={value.title || fallbackTitle} description={value.description || fallbackDescription} path={path} />
      <Field label="Search title" help="Shown as the blue link on Google. 50–60 characters works best." count={(value.title || '').length} max={60}>
        <input className="fi" value={value.title || ''} onChange={set('title')} placeholder={fallbackTitle} />
      </Field>
      <Field label="Search description" help="The grey text under the title. Say what the page offers and where (e.g. Jaipur)." count={(value.description || '').length} max={160}>
        <textarea className="fi" rows={3} value={value.description || ''} onChange={set('description')} placeholder={fallbackDescription} />
      </Field>
      <Field label="Keywords" optional help="Comma separated — the words customers type, e.g. lehenga stitching Jaipur, blouse tailor near me.">
        <input className="fi" value={value.keywords || ''} onChange={set('keywords')} />
      </Field>
      {showImage && (
        <Field label="Share image" optional help="Shown when the page is shared on WhatsApp, Facebook or X. 1200 × 630 px works best.">
          <MediaPicker value={value.image} onChange={(m) => onChange({ ...value, image: m?.url || '' })} />
        </Field>
      )}
      {showNoindex && (
        <div className="fld">
          <span className="fld-label">Search engine rules</span>
          <div className="rules-grid">
            <Toggle checked={value.noindex} onChange={set('noindex')} label="Hide the page from Google" hint="noindex — it won't show in search results" />
            <Toggle checked={value.nofollow} onChange={set('nofollow')} label="Don't follow its links" hint="nofollow — links on it pass no ranking" />
            <Toggle checked={value.nosnippet} onChange={set('nosnippet')} label="Show the page, not its text" hint="nosnippet — no text preview or AI summary of the content" />
            <Toggle checked={value.noarchive} onChange={set('noarchive')} label="No saved copy" hint="noarchive — no cached version" />
            <Toggle checked={value.noimageindex} onChange={set('noimageindex')} label="Keep images out of image search" hint="noimageindex" />
          </div>
        </div>
      )}
    </div>
  );
}

/** Colour picker + a box to type or paste the hex code (#1f7a55 or #1f7). */
export function HexInput({ value = '#888888', onChange, label = 'Colour' }) {
  const [txt, setTxt] = useState(value);
  useEffect(() => setTxt(value), [value]);
  const commit = (v) => {
    let x = v.trim();
    if (!x.startsWith('#')) x = `#${x}`;
    if (/^#[0-9a-f]{3}$/i.test(x)) x = `#${x.slice(1).split('').map((c) => c + c).join('')}`;
    if (/^#[0-9a-f]{6}$/i.test(x)) onChange(x.toLowerCase()); else setTxt(value);
  };
  return (
    <span className="hex-in">
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#888888'} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      <input className="fi" value={txt} onChange={(e) => setTxt(e.target.value)} onBlur={(e) => commit(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), commit(e.currentTarget.value))} onPaste={(e) => { const p = e.clipboardData.getData('text'); setTimeout(() => commit(p), 0); }} placeholder="#1f7a55" aria-label={`${label} hex code`} maxLength={7} spellCheck={false} />
    </span>
  );
}
