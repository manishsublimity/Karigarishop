// Extra field types for the content editor: link picker, banner looks (with pin placing),
// live previews of reels / testimonials, and the header menu tree.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Icon from '../components/Icon';
import { SITE_LINKS, orderMenu, linkKey } from '../lib/cms';
import { sized } from '../lib/media';
import { MediaPicker, Field, useDebounced, Badge } from './kit';

/* ---------------- link picker: pages, categories, types and products, with search ---------------- */
let catsCache = null;
export function LinkPicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 250);
  const [cats, setCats] = useState(catsCache || []);
  const [prods, setProds] = useState([]);
  const ref = useRef();
  useEffect(() => { if (!catsCache) api.get('/categories').then((r) => { catsCache = r.data; setCats(r.data); }).catch(() => {}); }, []);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  useEffect(() => {
    if (!open || dq.trim().length < 2) { setProds([]); return; }
    api.get('/products', { params: { keyword: dq, limit: 6 } }).then((r) => setProds(r.data.products)).catch(() => {});
  }, [dq, open]);

  const groups = useMemo(() => {
    const m = (l) => !q || l.toLowerCase().includes(q.toLowerCase());
    const pages = SITE_LINKS.filter(([u, l]) => m(l) || m(u)).map(([u, l]) => ({ u, l, icon: 'file' }));
    const top = cats.filter((c) => m(c.name)).map((c) => ({ u: `/shop?category=${encodeURIComponent(c.name)}`, l: c.name, icon: 'layers' }));
    const types = cats.flatMap((c) => c.children.filter((x) => m(x.name) || m(c.name)).map((x) => ({ u: `/shop?category=${encodeURIComponent(c.name)}&subCategory=${encodeURIComponent(x.name)}`, l: `${c.name} › ${x.name}`, icon: 'tag' })));
    return [['Pages', pages], ['Categories', top], ['Sub-categories', types.slice(0, q ? 30 : 12)], ['Products', prods.map((p) => ({ u: `/product/${p.slug}`, l: p.name, icon: 'bag', img: p.images?.[0]?.url }))]].filter(([, l]) => l.length);
  }, [q, cats, prods]);

  const all = groups.flatMap(([, l]) => l);
  const label = all.find((x) => x.u === value)?.l || SITE_LINKS.find(([u]) => u === value)?.[1];
  const external = /^https?:\/\//.test(value || '');
  return (
    <div className="lp" ref={ref}>
      <button type="button" className="lp-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Icon name={external ? 'external' : 'link'} size={14} />
        <span className="lp-val">{value ? <><strong>{label || (external ? 'Outside link' : 'Custom link')}</strong><em>{value}</em></> : <span className="muted">Choose where it opens…</span>}</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className="lp-pop">
          <div className="search-in"><Icon name="search" size={14} /><input className="fi" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, categories, products — or paste a link" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (/^(\/|https?:\/\/)/.test(q.trim())) { onChange(q.trim()); setOpen(false); } else if (all[0]) { onChange(all[0].u); setOpen(false); } } }} /></div>
          <div className="lp-list">
            {/^(\/|https?:\/\/)/.test(q.trim()) && <button type="button" className="lp-row" onClick={() => { onChange(q.trim()); setOpen(false); }}><Icon name="link" size={14} /><span>Use “{q.trim()}”</span></button>}
            {groups.map(([g, list]) => (
              <div key={g}>
                <span className="lp-g">{g}</span>
                {list.map((x) => (
                  <button type="button" key={x.u} className={`lp-row ${x.u === value ? 'on' : ''}`} onClick={() => { onChange(x.u); setOpen(false); setQ(''); }}>
                    {x.img ? <img src={sized(x.img, 60)} alt="" /> : <Icon name={x.icon} size={14} />}<span>{x.l}</span>{x.u === value && <Icon name="check" size={14} />}
                  </button>
                ))}
              </div>
            ))}
          </div>
          {value && <button type="button" className="lp-clear" onClick={() => { onChange(''); setOpen(false); }}>Remove link</button>}
        </div>
      )}
    </div>
  );
}

/* ---------------- one product (search & pick) ---------------- */
export function ProductPick({ value, onChange, placeholder = 'Search a product…' }) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 250);
  const [found, setFound] = useState([]);
  const [cur, setCur] = useState(null);
  useEffect(() => {
    if (!value) { setCur(null); return; }
    if (cur?._id === value) return;
    api.get('/admin/products', { params: { ids: value, limit: 1 } }).then((r) => setCur(r.data.products[0] || null)).catch(() => {});
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dq.trim()) { setFound([]); return; }
    api.get('/admin/products', { params: { keyword: dq, limit: 6 } }).then((r) => setFound(r.data.products)).catch(() => {});
  }, [dq]);
  if (cur) {
    return (
      <div className="pp-cur">
        <img src={sized(cur.images[0]?.url, 90)} alt="" />
        <span className="grow"><strong>{cur.name}</strong><span className="muted small">{cur.category}{cur.subCategory ? ` › ${cur.subCategory}` : ''} · {inr(cur.price)}</span></span>
        <button type="button" className="ab ab-sm" onClick={() => { onChange(''); setCur(null); }}>Change</button>
      </div>
    );
  }
  return (
    <div className="pp">
      <div className="search-in"><Icon name="search" size={14} /><input className="fi" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} /></div>
      {found.length > 0 && (
        <div className="pp-list">
          {found.map((p) => (
            <button type="button" key={p._id} className="lp-row" onClick={() => { setCur(p); onChange(p._id); setQ(''); }}>
              <img src={sized(p.images[0]?.url, 60)} alt="" /><span>{p.name}</span><em className="muted small">{inr(p.price)}</em>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- banner looks ---------------- */
function PinPlacer({ image, pieces, active, onPlace }) {
  const ref = useRef();
  const place = (e) => {
    const r = ref.current.getBoundingClientRect();
    onPlace(Math.round(((e.clientX - r.left) / r.width) * 100), Math.round(((e.clientY - r.top) / r.height) * 100));
  };
  return (
    <div className="pin-stage" ref={ref} onClick={place} role="presentation">
      {image ? <img src={image} alt="" draggable="false" /> : <span className="muted small">Upload the model photo first</span>}
      {pieces.map((p, i) => (
        <span key={i} className={`pin-dot ${i === active ? 'on' : ''}`} style={{ left: `${p.x ?? 50}%`, top: `${p.y ?? 50}%` }}>{i + 1}</span>
      ))}
    </div>
  );
}

export function LooksInput({ value = [], onChange }) {
  const [open, setOpen] = useState(0);
  const [pin, setPin] = useState(0);
  const upd = (i, patch) => onChange(value.map((L, j) => (j === i ? { ...L, ...patch } : L)));
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); setOpen(j); };
  return (
    <div className="fld">
      <span className="fld-label">Looks on the runway <em>({value.length})</em></span>
      <span className="fld-help">Each look = one full-length photo of a model on a plain/transparent background + up to 4 products pinned on it. Click on the photo to place the selected pin. When a visitor opens a look, these products show with price and a link.</span>
      <div className="rep">
        {value.map((L, i) => (
          <div key={i} className={`rep-item ${open === i ? 'open' : ''}`}>
            <div className="rep-item-head" role="button" tabIndex={0} onClick={() => setOpen(open === i ? -1 : i)} onKeyDown={(e) => e.key === 'Enter' && setOpen(open === i ? -1 : i)}>
              <span className="rep-n">{i + 1}</span>
              {L.image && <img src={L.image} alt="" style={{ width: 22, height: 34, objectFit: 'cover', borderRadius: 4 }} />}
              <strong>{L.name || `Look ${i + 1}`}</strong>
              <span className="muted small">{(L.pieces || []).length} pieces</span>
              <span className="row" style={{ gap: 2, flexWrap: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                <button type="button" className="ab ab-sm ab-icon ab-ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><Icon name="chevronUp" size={14} /></button>
                <button type="button" className="ab ab-sm ab-icon ab-ghost" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><Icon name="chevronDown" size={14} /></button>
                <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => window.confirm(`Remove “${L.name || `Look ${i + 1}`}”?`) && onChange(value.filter((_, j) => j !== i))} aria-label="Remove look"><Icon name="trash" size={13} /></button>
              </span>
            </div>
            {open === i && (
              <div className="rep-item-body look-edit">
                <div className="look-photo">
                  <PinPlacer image={L.image} pieces={L.pieces || []} active={pin} onPlace={(x, y) => (L.pieces || [])[pin] && upd(i, { pieces: L.pieces.map((p, k) => (k === pin ? { ...p, x, y } : p)) })} />
                  <MediaPicker value={L.image} onChange={(m) => upd(i, { image: m?.url || '', imageLarge: '' })} label="Model photo" hint="Full-length, 9:16, plain background" />
                </div>
                <div className="stack">
                  <Field label="Look name"><input className="fi" value={L.name || ''} onChange={(e) => upd(i, { name: e.target.value })} placeholder="e.g. The Sangeet Edit" /></Field>
                  <span className="fld-label">Pinned products</span>
                  {(L.pieces || []).map((p, k) => (
                    <div key={k} className={`piece-row ${pin === k ? 'on' : ''}`} onClick={() => setPin(k)} role="presentation">
                      <span className="pin-dot static">{k + 1}</span>
                      <div className="grow"><ProductPick value={p.product} onChange={(id) => upd(i, { pieces: L.pieces.map((x, j) => (j === k ? { ...x, product: id } : x)) })} /></div>
                      <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={(e) => { e.stopPropagation(); upd(i, { pieces: L.pieces.filter((_, j) => j !== k) }); setPin(0); }} aria-label="Remove piece"><Icon name="close" size={13} /></button>
                    </div>
                  ))}
                  {(L.pieces || []).length < 4 && <button type="button" className="ab ab-sm" style={{ justifySelf: 'start', borderStyle: 'dashed' }} onClick={() => { upd(i, { pieces: [...(L.pieces || []), { product: '', x: 50, y: 30 + (L.pieces || []).length * 25 }] }); setPin((L.pieces || []).length); }}><Icon name="plus" size={13} /> Pin a product</button>}
                  <p className="fld-help">Selected pin: <strong>{pin + 1}</strong> — click on the photo where that piece is worn.</p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      {value.length < 10 && <button type="button" className="ab ab-sm" style={{ justifySelf: 'start', borderStyle: 'dashed' }} onClick={() => { onChange([...value, { name: '', image: '', pieces: [] }]); setOpen(value.length); setPin(0); }}><Icon name="plus" size={13} /> Add a look</button>}
    </div>
  );
}

/* ---------------- live previews ---------------- */
export function ReelsPreview({ tag }) {
  const [list, setList] = useState(null);
  useEffect(() => { api.get('/admin/reels').then((r) => setList(r.data)).catch(() => setList([])); }, []);
  if (!list) return null;
  const shown = list.filter((r) => r.active && (!tag || (r.tags || []).includes(tag)));
  const tags = [...new Set(list.flatMap((r) => r.tags || []))];
  return (
    <div className="fld">
      <span className="fld-label">Reels showing now <em>({shown.length} of {list.length})</em><Link to="/admin/reels" className="alink small" style={{ marginLeft: 'auto' }}>Add or manage reels →</Link></span>
      <div className="mini-strip">
        {shown.slice(0, 12).map((r) => <span key={r._id} className="mini-reel" title={r.title}>{(r.poster?.url || r.product?.images?.[0]?.url) && <img src={r.poster?.url || sized(r.product.images[0].url, 120)} alt="" />}<em>{r.title}</em></span>)}
        {!shown.length && <span className="muted small">No reels match — add some in Website → Reels.</span>}
      </div>
      {tags.length > 0 && <span className="fld-help">Tags in use: {tags.join(', ')}</span>}
    </div>
  );
}

export function TestimonialsPreview() {
  const [list, setList] = useState(null);
  useEffect(() => { api.get('/admin/testimonials').then((r) => setList(r.data)).catch(() => setList([])); }, []);
  if (!list) return null;
  const live = list.filter((t) => t.active);
  return (
    <div className="fld">
      <span className="fld-label">Showing now<Link to="/admin/testimonials" className="alink small" style={{ marginLeft: 'auto' }}>Add or manage testimonials →</Link></span>
      <div className="row"><Badge tone="blue" plain>{live.filter((t) => t.type !== 'video').length} written</Badge><Badge tone="violet" plain>{live.filter((t) => t.type === 'video').length} videos</Badge>{list.length - live.length > 0 && <Badge tone="" plain>{list.length - live.length} hidden</Badge>}</div>
      <span className="fld-help">Written reviews rotate on the left; video reviews slide on the right. The newest-edited show first.</span>
    </div>
  );
}

/** Closes a popover when you click anywhere outside it (or press Esc). */
export function useOutside(open, onClose) {
  const ref = useRef();
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const key = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open, onClose]);
  return ref;
}

/** A small card that opens next to a menu item. */
function Pop({ open, onClose, children, title, wide }) {
  const ref = useOutside(open, onClose);
  if (!open) return null;
  return (
    <div className={`mt-pop ${wide ? 'wide' : ''}`} ref={ref} role="dialog" aria-label={title}>
      <div className="mt-pop-head"><strong>{title}</strong><button type="button" className="ab ab-sm ab-icon ab-ghost" onClick={onClose} aria-label="Close"><Icon name="close" size={13} /></button></div>
      {children}
    </div>
  );
}

/** One sub-category chip in the menu: click to rename, move, take out of the menu, hide or delete. */
function SubChip({ ch, parent, tree, onSave, onDelete }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(ch.name);
  useEffect(() => setName(ch.name), [ch.name]);
  const done = () => setOpen(false);
  return (
    <span className={`mt-chip ${ch.active ? '' : 'off'}`}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} title={ch.active ? 'Rename, move or remove' : 'Hidden in the shop'}>{ch.name} <i>{ch.productCount}</i></button>
      <Pop open={open} onClose={done} title={`${parent.name} › ${ch.name}`}>
        <form className="fld" onSubmit={(e) => { e.preventDefault(); if (name.trim() && name.trim() !== ch.name) onSave(ch, { name: name.trim() }, 'Renamed').then(done); }}>
          <span>Name</span>
          <span className="mt-pop-line"><input className="fi" value={name} onChange={(e) => setName(e.target.value)} /><button className="ab ab-sm ab-primary" disabled={!name.trim() || name.trim() === ch.name}>Save</button></span>
        </form>
        <label className="fld"><span>Move to another category</span>
          <select className="fi" value="" onChange={(e) => e.target.value && onSave(ch, { parent: e.target.value }, `${ch.name} moved — its ${ch.productCount} products moved too`).then(done)}>
            <option value="">Choose a category…</option>
            {tree.filter((t) => t._id !== parent._id).map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
          </select>
        </label>
        <div className="mt-pop-acts">
          <button type="button" className="ab ab-sm" onClick={() => onSave(ch, { showInMenu: false }, `${ch.name} taken out of the menu — add it back with “+ Add”`).then(done)}><Icon name="close" size={13} /> Remove from menu</button>
          <button type="button" className="ab ab-sm" onClick={() => onSave(ch, { active: !ch.active }, ch.active ? `${ch.name} hidden in the shop` : `${ch.name} visible in the shop`).then(done)}><Icon name="eye" size={13} /> {ch.active ? 'Hide in shop' : 'Show in shop'}</button>
          <button type="button" className="ab ab-sm ab-ghost ab-danger" onClick={() => onDelete(ch).then((ok) => ok && done())}><Icon name="trash" size={13} /> Delete</button>
        </div>
      </Pop>
    </span>
  );
}

/** "+ Add": pick one of this category's sub-categories that isn't in the menu yet — or create a new one. */
function AddSub({ parent, onSave, onAdd }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const out = parent.children.filter((c) => c.showInMenu === false);
  const m = (s) => !q.trim() || s.toLowerCase().includes(q.trim().toLowerCase());
  const list = out.filter((c) => m(c.name));
  const inMenu = parent.children.filter((c) => c.showInMenu !== false && m(c.name));
  const exists = parent.children.some((c) => c.name.toLowerCase() === q.trim().toLowerCase());
  const close = () => { setOpen(false); setQ(''); };
  return (
    <span className="mt-chip">
      <button type="button" className="add" onClick={() => setOpen((o) => !o)} aria-expanded={open} title={out.length ? `${out.length} sub-categories are not in the menu` : "Add a sub-category"}><Icon name="plus" size={12} /> Add{out.length ? <b>{out.length}</b> : null}</button>
      <Pop open={open} onClose={close} title={`Add to ${parent.name}`} wide>
        <div className="search-in"><Icon name="search" size={14} /><input className="fi" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search or type a new name" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0]) onSave(list[0], { showInMenu: true, active: true }, `${list[0].name} added to the menu`).then(close); else if (q.trim() && !exists) onAdd(parent, q.trim()).then(close); } }} /></div>
        <div className="lp-list">
          <span className="lp-g">{`Not in the menu yet · ${out.length}`}</span>
          {list.map((c) => (
            <button type="button" key={c._id} className="lp-row" onClick={() => onSave(c, { showInMenu: true, active: true }, `${c.name} added to the menu`).then(close)}>
              <Icon name="tag" size={14} /><span>{c.name}</span><em className="muted small">{c.productCount} products{c.active ? '' : ' · hidden'}</em>
            </button>
          ))}
          {out.length > 0 && !list.length && <span className="lp-empty">No match in {parent.name}.</span>}
          {inMenu.length > 0 && <span className="lp-g">Already in the menu · {parent.children.length - out.length}</span>}
          {inMenu.map((c) => <span key={c._id} className="lp-row is-in"><Icon name="check" size={14} /><span>{c.name}</span><em className="muted small">{c.productCount} products</em></span>)}
          {q.trim() && !exists && (
            <button type="button" className="lp-row atm-custom" onClick={() => onAdd(parent, q.trim()).then(close)}><Icon name="plus" size={14} /><span>Create “{q.trim()}” in {parent.name}</span></button>
          )}
        </div>
      </Pop>
    </span>
  );
}

/** "+ Add to menu": pick anything — built-in items, categories, pages, sub-categories, products or your own link. */
function AddToMenu({ hidden, cats, onPick }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const dq = useDebounced(q, 250);
  const [prods, setProds] = useState([]);
  const ref = useOutside(open, () => setOpen(false));
  useEffect(() => {
    if (!open || dq.trim().length < 2) { setProds([]); return; }
    api.get('/products', { params: { keyword: dq, limit: 6 } }).then((r) => setProds(r.data.products)).catch(() => {});
  }, [dq, open]);
  const m = (s) => !q || String(s).toLowerCase().includes(q.toLowerCase());
  const url = /^(\/|https?:\/\/)/.test(q.trim()) ? q.trim() : '';
  const groups = [
    ['Removed from the menu', hidden.filter((h) => m(h.label)).map((h) => ({ ...h, icon: h.icon || 'plus', note: 'Add back' }))],
    ['Pages', SITE_LINKS.filter(([u, l]) => m(l) || m(u)).map(([u, l]) => ({ kind: 'link', label: l.replace(/ — .*/, ''), url: u, icon: 'file' }))],
    ['Sub-categories', cats.flatMap((c) => c.children.filter((x) => m(x.name) || m(c.name)).map((x) => ({ kind: 'link', label: x.name, url: `/shop?category=${encodeURIComponent(c.name)}&subCategory=${encodeURIComponent(x.name)}`, icon: 'tag', note: c.name }))).slice(0, q ? 40 : 10)],
    ['Products', prods.map((p) => ({ kind: 'link', label: p.name, url: `/product/${p.slug}`, img: p.images?.[0]?.url }))],
  ].filter(([, l]) => l.length);
  const pick = (x) => { onPick(x); setOpen(false); setQ(''); };
  return (
    <div className="atm" ref={ref}>
      <button type="button" className="ab ab-sm ab-primary" onClick={() => setOpen((o) => !o)} aria-expanded={open}><Icon name="plus" size={13} /> Add to menu</button>
      {open && (
        <div className="lp-pop atm-pop">
          <div className="search-in"><Icon name="search" size={14} /><input className="fi" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search pages, categories, products — or paste a link" /></div>
          <div className="lp-list">
            <button type="button" className="lp-row atm-custom" onClick={() => pick({ kind: 'link', label: url ? '' : q.trim(), url })}>
              <Icon name="link" size={14} /><span>{url ? <>Add the link “{url}”</> : q.trim() ? <>Add “{q.trim()}” as your own link</> : 'Your own link (type a name & choose where it opens)'}</span>
            </button>
            {groups.map(([g, list]) => (
              <div key={g}>
                <span className="lp-g">{g}</span>
                {list.map((x) => (
                  <button type="button" key={(x.key || x.url) + x.label} className="lp-row" onClick={() => pick(x)}>
                    {x.img ? <img src={sized(x.img, 60)} alt="" /> : <Icon name={x.icon || 'link'} size={14} />}<span>{x.label}</span>{x.note && <em className="muted small">{x.note}</em>}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const newId = () => Math.random().toString(36).slice(2, 9);

/** Header: the whole menu in one place — drag to reorder, rename inline, remove, and add anything. */
export function MenuTree({ data, setField }) {
  const [tree, setTree] = useState(null);
  const [drag, setDrag] = useState(null);
  const [over, setOver] = useState(null);
  const load = () => api.get('/admin/categories').then((r) => setTree(r.data)).catch(() => setTree([]));
  useEffect(() => { load(); }, []);
  if (!tree) return null;
  const save = async (c, body, msg) => { try { await api.put(`/admin/categories/${c._id}`, body); if (msg) toast.success(msg); await load(); } catch (e) { toast.error(errMsg(e)); } };
  const addSub = async (parent, name) => { try { await api.post('/admin/categories', { name, parent: parent._id, showInMenu: true }); toast.success(`“${name}” added to ${parent.name}`); await load(); } catch (e) { toast.error(errMsg(e)); } };
  const delSub = async (c) => {
    if (!window.confirm(`Delete “${c.name}”?`)) return false;
    try { await api.delete(`/admin/categories/${c._id}`); toast.success('Deleted'); await load(); return true; } catch (e) { toast.error(errMsg(e)); return false; }
  };

  const links = data.links || [];
  const setLinks = (l) => setField?.('links', l);
  const setLink = (i, patch) => setLinks(links.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const mains = tree.filter((c) => c.name !== 'Accessories');
  const showCats = data.showCategories !== false;

  // every item that can be in the menu, in the default order
  const all = [
    { key: 'home', on: data.showHome !== false, label: data.homeLabel || 'Home', icon: 'home' },
    { key: 'shop', on: data.showShop !== false, label: data.shopLabel || 'Shop', icon: 'grid' },
    ...mains.map((c) => ({ key: `c:${c.name}`, on: showCats && c.showInMenu !== false, label: c.name, icon: 'layers', cat: c })),
    ...links.map((l, i) => ({ key: linkKey(l, i), on: true, label: l.label, link: l, i })),
    { key: 'trending', on: data.showTrending !== false, label: data.trendingLabel || 'Trending', icon: 'flame' },
  ];
  const items = orderMenu(all.filter((x) => x.on).map((x) => x.key), data.menuOrder).map((k) => all.find((x) => x.key === k));
  const keys = items.map((x) => x.key);
  const setOrder = (k) => setField?.('menuOrder', k);
  const move = (from, to) => { if (to < 0 || to >= keys.length || from === to) return; const k = [...keys]; const [x] = k.splice(from, 1); k.splice(to, 0, x); setOrder(k); };

  const remove = (it) => {
    if (it.key === 'home') setField?.('showHome', false);
    else if (it.key === 'shop') setField?.('showShop', false);
    else if (it.key === 'trending') setField?.('showTrending', false);
    else if (it.cat) save(it.cat, { showInMenu: false }, `${it.cat.name} removed from the menu`);
    else if (it.link && window.confirm(`Remove “${it.link.label || 'this link'}” from the menu?`)) { setLinks(links.filter((_, j) => j !== it.i)); setOrder(keys.filter((k) => k !== it.key)); }
  };
  const hidden = all.filter((x) => !x.on && !x.link).map((x) => ({ kind: 'builtin', key: x.key, label: x.cat ? `${x.label} (with dropdown)` : x.key === 'shop' ? `${x.label} (all categories dropdown)` : x.label, icon: x.icon, cat: x.cat }));
  const pick = async (x) => {
    if (x.kind === 'builtin') {
      if (x.key === 'home') setField?.('showHome', true);
      else if (x.key === 'shop') setField?.('showShop', true);
      else if (x.key === 'trending') setField?.('showTrending', true);
      else if (x.cat) { if (!showCats) setField?.('showCategories', true); await save(x.cat, { showInMenu: true }, `${x.cat.name} is back in the menu`); }
      setOrder([...keys.filter((k) => k !== x.key), x.key]);
      return;
    }
    const id = newId();
    setLinks([...links, { id, label: x.label || '', url: x.url || '', children: [] }]);
    setOrder([...keys, `l:${id}`]);
  };

  const row = (it, idx) => {
    const dnd = {
      draggable: true,
      onDragStart: (e) => { setDrag(idx); e.dataTransfer.effectAllowed = 'move'; },
      onDragOver: (e) => { e.preventDefault(); if (over !== idx) setOver(idx); },
      onDrop: (e) => { e.preventDefault(); move(drag, idx); setDrag(null); setOver(null); },
      onDragEnd: () => { setDrag(null); setOver(null); },
    };
    const handle = (
      <span className="mt-move">
        <span className="drag-handle" title="Drag to move"><Icon name="drag" size={15} /></span>
        <button type="button" onClick={() => move(idx, idx - 1)} disabled={!idx} aria-label="Move up"><Icon name="chevronUp" size={12} /></button>
        <button type="button" onClick={() => move(idx, idx + 1)} disabled={idx === keys.length - 1} aria-label="Move down"><Icon name="chevronDown" size={12} /></button>
      </span>
    );
    const del = <button type="button" className="ab ab-sm ab-icon ab-ghost mt-del" onClick={() => remove(it)} aria-label={`Remove ${it.label} from the menu`} title="Remove from the menu"><Icon name="close" size={14} /></button>;
    const cls = `mt-item ${drag === idx ? 'is-dragging' : ''} ${over === idx && drag !== null && drag !== idx ? 'is-over' : ''}`;

    if (it.cat) {
      const c = it.cat;
      return (
        <div key={it.key} className={cls} {...dnd}>
          <div className={`mt-row ${c.active ? '' : 'off'}`}>
            {handle}
            <Icon name="layers" size={14} />
            <Link to={`/admin/products?category=${encodeURIComponent(c.name)}`} className="mt-catname" title="See its products"><strong>{c.name}</strong></Link>
            <em>{c.active ? `dropdown · ${c.productCount} products` : 'hidden in the shop'}</em>
            {del}
          </div>
          <div className="mt-children">
            {c.children.filter((ch) => ch.showInMenu !== false).map((ch) => <SubChip key={ch._id} ch={ch} parent={c} tree={tree} onSave={save} onDelete={delSub} />)}
            <AddSub parent={c} onSave={save} onAdd={addSub} />
          </div>
        </div>
      );
    }
    if (it.link) {
      const l = it.link; const i = it.i;
      return (
        <div key={it.key} className={cls} {...dnd}>
          <div className="mt-row edit own">
            {handle}
            <Icon name="link" size={14} />
            <input className="fi" value={l.label || ''} onChange={(e) => setLink(i, { label: e.target.value })} placeholder="Menu text" aria-label="Menu link text" autoFocus={!l.label} />
            <LinkPicker value={l.url} onChange={(u) => setLink(i, { url: u })} />
            {del}
          </div>
          <div className="mt-sublinks">
            {(l.children || []).map((ch, k) => (
              <div key={k} className="mt-row edit sub">
                <Icon name="chevronRight" size={12} />
                <input className="fi" value={ch.label || ''} onChange={(e) => setLink(i, { children: l.children.map((x, n) => (n === k ? { ...x, label: e.target.value } : x)) })} placeholder="Dropdown text" aria-label="Dropdown link text" />
                <LinkPicker value={ch.url} onChange={(u) => setLink(i, { children: l.children.map((x, n) => (n === k ? { ...x, url: u } : x)) })} />
                <button type="button" className="ab ab-sm ab-icon ab-ghost" onClick={() => setLink(i, { children: l.children.filter((_, n) => n !== k) })} aria-label="Remove dropdown link"><Icon name="close" size={13} /></button>
              </div>
            ))}
            <button type="button" className="mt-addsub" onClick={() => setLink(i, { children: [...(l.children || []), { label: '', url: '' }] })}><Icon name="plus" size={11} /> Dropdown link</button>
          </div>
        </div>
      );
    }
    const field = { home: 'homeLabel', shop: 'shopLabel', trending: 'trendingLabel' }[it.key];
    const note = { home: 'opens the home page', shop: 'dropdown with every category', trending: 'products marked “Viral”' }[it.key];
    return (
      <div key={it.key} className={cls} {...dnd}>
        <div className="mt-row edit">
          {handle}
          <Icon name={it.icon} size={14} />
          <input className="fi" value={data[field] ?? it.label} onChange={(e) => setField?.(field, e.target.value)} aria-label={`${it.label} text`} />
          <em>{note}</em>
          {del}
        </div>
      </div>
    );
  };

  return (
    <div className="menu-tree">
      <div className="mt-bar">
        <span className="muted small">{items.length} items in the menu</span>
        <AddToMenu hidden={hidden} cats={mains} onPick={pick} />
      </div>
      {items.map(row)}
      {!items.length && <div className="mt-row muted">The menu is empty — click “Add to menu”.</div>}
    </div>
  );
}

/* ---------------- social links with icons ---------------- */
export const PLATFORMS = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['whatsapp', 'WhatsApp'], ['x', 'X (Twitter)'], ['linkedin', 'LinkedIn'], ['pinterest', 'Pinterest'], ['threads', 'Threads'], ['telegram', 'Telegram'], ['website', 'Other website']];
export function SocialsInput({ value, onChange }) {
  // older saved data was an object { instagram: url, … }
  const list = Array.isArray(value) ? value : Object.entries(value || {}).filter(([, u]) => u).map(([platform, url]) => ({ platform, url }));
  const set = (l) => onChange(l);
  return (
    <div className="fld">
      <span className="fld-label">Social links</span>
      <div className="stack" style={{ gap: 6 }}>
        {list.map((s, i) => (
          <div key={i} className="social-row">
            <span className="social-ic"><Icon name={s.platform === 'website' ? 'globe' : s.platform} size={16} /></span>
            <select className="fi" value={s.platform} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, platform: e.target.value } : x)))} aria-label="Platform">
              {PLATFORMS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <input className="fi" value={s.url} onChange={(e) => set(list.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} placeholder="https://…" aria-label="Link" />
            <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => set(list.filter((_, j) => j !== i))} aria-label="Remove"><Icon name="close" size={14} /></button>
          </div>
        ))}
      </div>
      <button type="button" className="ab ab-sm" style={{ justifySelf: 'start', borderStyle: 'dashed' }} onClick={() => set([...list, { platform: PLATFORMS.find(([k]) => !list.some((x) => x.platform === k))?.[0] || 'website', url: '' }])}><Icon name="plus" size={13} /> Add a social link</button>
    </div>
  );
}

/* ---------------- home "Shop by category": pick categories / types / collections ---------------- */
export function CategoryTiles({ value = [], onChange }) {
  const [menu, setMenu] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => { api.get('/products/menu').then((r) => setMenu(r.data.menu)).catch(() => setMenu([])); }, []);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  if (!menu) return null;
  const options = [
    ...menu.map((m) => ({ kind: 'category', name: m.category, label: m.category, sub: `${m.count} products`, image: m.image })),
    ...menu.flatMap((m) => m.subCategories.map((s) => ({ kind: 'type', name: s.name, parent: m.category, label: `${m.category} › ${s.name}`, sub: `${s.count} products`, image: s.image }))),
    ...[...new Map(menu.flatMap((m) => m.styles).map((s) => [s.name, s])).values()].map((s) => ({ kind: 'style', name: s.name, label: `Collection · ${s.name}`, sub: 'collection', image: s.image })),
  ];
  const key = (o) => `${o.kind}:${o.parent || ''}:${o.name}`;
  const picked = value.map((v) => options.find((o) => key(o) === key(v)) || { ...v, label: v.label || v.name });
  const found = options.filter((o) => !value.some((v) => key(v) === key(o)) && (!q || o.label.toLowerCase().includes(q.toLowerCase())));
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="fld" ref={ref} style={{ position: 'relative' }}>
      <span className="fld-label">Tiles on the home page <em>({value.length} of max 7)</em></span>
      <div className="chips2">
        {picked.map((o, i) => (
          <span key={key(o)} className="chip2 on" style={{ cursor: 'default', gap: 6 }}>
            {o.image && <img src={sized(o.image, 60)} alt="" style={{ width: 18, height: 18, borderRadius: 4, objectFit: 'cover' }} />}
            {o.label}
            <button type="button" onClick={() => move(i, -1)} aria-label="Move left" disabled={i === 0}><Icon name="arrowLeft" size={11} /></button>
            <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${o.label}`}><Icon name="close" size={12} /></button>
          </span>
        ))}
        {value.length < 7 && <button type="button" className="chip2" style={{ borderStyle: 'dashed' }} onClick={() => setOpen(true)}><Icon name="plus" size={13} /> Add a category</button>}
      </div>
      {!value.length && <span className="fld-help">Nothing chosen — the home page shows your main categories automatically.</span>}
      {open && (
        <div className="lp-pop" style={{ top: '100%' }}>
          <div className="search-in"><Icon name="search" size={14} /><input className="fi" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your categories, sub-categories or collections…" /></div>
          <div className="lp-list">
            {found.slice(0, 40).map((o) => (
              <button type="button" key={key(o)} className="lp-row" onClick={() => { onChange([...value, { kind: o.kind, name: o.name, parent: o.parent }]); setQ(''); if (value.length + 1 >= 7) setOpen(false); }}>
                {o.image ? <img src={sized(o.image, 60)} alt="" /> : <Icon name="layers" size={14} />}<span>{o.label}</span><em className="muted small">{o.sub}</em>
              </button>
            ))}
            {!found.length && <p className="muted small" style={{ padding: 8 }}>Nothing matches.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- reels: show only one tag ---------------- */
export function ReelTagSelect({ value, onChange, label, help }) {
  const [tags, setTags] = useState([]);
  useEffect(() => { api.get('/admin/reels').then((r) => setTags([...new Set(r.data.flatMap((x) => x.tags || []))].sort())).catch(() => {}); }, []);
  return (
    <Field label={label} help={help}>
      <select className="fi" value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">All reels</option>
        {tags.map((t) => <option key={t} value={t}>#{t}</option>)}
      </select>
    </Field>
  );
}

/* ---------------- footer "Get in touch" lines ---------------- */
const CONTACT_ICONS = [['phone', 'Phone'], ['mail', 'Email'], ['whatsapp', 'WhatsApp'], ['pin', 'Address'], ['clock', 'Hours'], ['heart', 'Wishlist'], ['link', 'Link']];
export const DEFAULT_CONTACT = [
  { icon: 'phone', text: '{phone}', url: 'tel:{phone}' },
  { icon: 'mail', text: '{email}', url: 'mailto:{email}' },
  { icon: 'heart', text: 'Wishlist', url: '/wishlist' },
];
export function ContactLines({ value, onChange }) {
  const list = Array.isArray(value) ? value : DEFAULT_CONTACT;
  const set = (i, k, v) => onChange(list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="fld">
      <span className="fld-label">Lines in the “Get in touch” column</span>
      <span className="fld-help">Write {'{phone}'}, {'{email}'} or {'{whatsapp}'} to use the numbers from Logo & brand. Leave the link empty for plain text (e.g. an address).</span>
      <div className="rep">
        {list.map((c, i) => (
          <div key={i} className="rep-line contact">
            <select className="fi" value={c.icon} onChange={(e) => set(i, 'icon', e.target.value)} aria-label="Icon">{CONTACT_ICONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
            <input className="fi" value={c.text} onChange={(e) => set(i, 'text', e.target.value)} placeholder="Text shown" aria-label="Text" />
            <input className="fi" value={c.url || ''} onChange={(e) => set(i, 'url', e.target.value)} placeholder="Link (optional)" aria-label="Link" />
            <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => onChange(list.filter((_, j) => j !== i))} aria-label="Remove"><Icon name="trash" size={13} /></button>
          </div>
        ))}
      </div>
      <button type="button" className="ab ab-sm" style={{ justifySelf: 'start', borderStyle: 'dashed' }} onClick={() => onChange([...list, { icon: 'pin', text: '', url: '' }])}><Icon name="plus" size={13} /> Add a line</button>
    </div>
  );
}
