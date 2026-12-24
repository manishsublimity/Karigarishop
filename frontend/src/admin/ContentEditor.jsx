// Form builder for website content: turns a page's schema (lib/cms.js) into friendly fields,
// with a section menu, live "unsaved changes" state, search settings and restore-to-default.
import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { ALL, SITE_LINKS, merge } from '../lib/cms';
import { invalidateContent } from '../lib/content';
import { sized } from '../lib/media';
import { Card, Field, Toggle, MediaPicker, SeoFields, HelpBox, ago, useDebounced } from './kit';
import { LinkPicker, LooksInput, ReelsPreview, TestimonialsPreview, MenuTree, SocialsInput, CategoryTiles, ReelTagSelect, ContactLines } from './editorFields';

const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const blankFor = (fields) => Object.fromEntries(fields.map((f) => [f.k, f.t === 'list' || f.t === 'tags' || f.t === 'products' || f.t === 'images' ? [] : f.t === 'toggle' ? true : f.t === 'link' ? { label: '', url: '' } : f.t === 'group' ? blankFor(f.fields) : '']));

/* ---------------- individual inputs ---------------- */
let catCache = null;
function useCategories() {
  const [cats, setCats] = useState(catCache || []);
  useEffect(() => { if (!catCache) api.get('/categories').then((r) => { catCache = r.data; setCats(r.data); }).catch(() => {}); }, []);
  return cats;
}

function UrlInput({ value, onChange, placeholder = '/shop or https://…' }) {
  const cats = useCategories();
  const id = useMemo(() => `links-${Math.random().toString(36).slice(2)}`, []);
  const known = [...SITE_LINKS, ...cats.map((c) => [`/shop?category=${encodeURIComponent(c.name)}`, `Category: ${c.name}`])];
  const label = known.find(([u]) => u === value)?.[1];
  return (
    <>
      <input className="fi" list={id} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      <datalist id={id}>{known.map(([u, l]) => <option key={u} value={u}>{l}</option>)}</datalist>
      {label && <span className="fld-help">→ {label}</span>}
    </>
  );
}

function TagsInput({ value = [], onChange, placeholder = 'Type and press Enter' }) {
  const [t, setT] = useState('');
  const add = () => { const v = t.trim(); if (v) onChange([...(value || []), v]); setT(''); };
  return (
    <div className="stack" style={{ gap: 8 }}>
      {value?.length > 0 && (
        <div className="chips2">
          {value.map((x, i) => (
            <span key={`${x}${i}`} className="chip2" style={{ cursor: 'default', height: 'auto', minHeight: 30, padding: '4px 10px', whiteSpace: 'normal' }}>
              {x}
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${x}`}><Icon name="close" size={12} /></button>
            </span>
          ))}
        </div>
      )}
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <input className="fi" value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} placeholder={placeholder} />
        <button type="button" className="ab" onClick={add} disabled={!t.trim()}>Add</button>
      </div>
    </div>
  );
}

function ProductsInput({ value = [], onChange }) {
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const [found, setFound] = useState([]);
  const [chosen, setChosen] = useState([]);
  useEffect(() => {
    if (!value.length) { setChosen([]); return; }
    api.get('/admin/products', { params: { ids: value.join(','), limit: 50 } }).then((r) => setChosen(value.map((id) => r.data.products.find((p) => p._id === id)).filter(Boolean))).catch(() => {});
  }, [value.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dq.trim()) { setFound([]); return; }
    api.get('/admin/products', { params: { keyword: dq, limit: 8 } }).then((r) => setFound(r.data.products)).catch(() => {});
  }, [dq]);
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div className="stack" style={{ gap: 8 }}>
      {chosen.map((p, i) => (
        <div key={p._id} className="li" style={{ border: '1px solid var(--a-line)', borderRadius: 10, padding: '6px 8px' }}>
          <img className="thumb sq" style={{ width: 34, height: 34 }} src={sized(p.images[0]?.url, 80)} alt="" />
          <span className="grow"><strong style={{ fontWeight: 500 }}>{p.name}</strong><span className="muted small">{inr(p.price)}</span></span>
          <button type="button" className="ab ab-sm ab-icon ab-ghost" onClick={() => move(i, -1)} aria-label="Move up"><Icon name="chevronUp" size={14} /></button>
          <button type="button" className="ab ab-sm ab-icon ab-ghost" onClick={() => move(i, 1)} aria-label="Move down"><Icon name="chevronDown" size={14} /></button>
          <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => onChange(value.filter((x) => x !== p._id))} aria-label="Remove"><Icon name="close" size={14} /></button>
        </div>
      ))}
      <div className="search-in"><Icon name="search" size={15} /><input className="fi" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a product to add…" /></div>
      {found.filter((p) => !value.includes(p._id)).map((p) => (
        <button type="button" key={p._id} className="li" style={{ border: '1px dashed var(--a-line)', borderRadius: 10, padding: '6px 8px', background: 'var(--a-surface)', cursor: 'pointer', textAlign: 'left', font: 'inherit' }} onClick={() => { onChange([...value, p._id]); setQ(''); }}>
          <img className="thumb sq" style={{ width: 34, height: 34 }} src={sized(p.images[0]?.url, 80)} alt="" />
          <span className="grow"><strong style={{ fontWeight: 500 }}>{p.name}</strong><span className="muted small">{p.category} · {inr(p.price)}</span></span>
          <Icon name="plus" size={15} />
        </button>
      ))}
    </div>
  );
}

/* ---------------- one field ---------------- */
function FieldInput({ f, value, onChange, ctx, setField }) {
  const cats = useCategories();
  switch (f.t) {
    case 'text': return <Field label={f.label} help={f.help}><input className="fi" value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={f.ph} /></Field>;
    case 'textarea': return <Field label={f.label} help={f.help}><textarea className="fi" rows={f.rows || 3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} /></Field>;
    case 'rich': return <Field label={f.label} help={f.help || 'Blank line = new paragraph · start a line with “- ” for bullets or “1. ” for steps · **bold** · *italic* · [link text](/page)'}><textarea className="fi" rows={f.rows || 6} value={value ?? ''} onChange={(e) => onChange(e.target.value)} style={{ fontFamily: 'inherit' }} /></Field>;
    case 'url': return <div className="fld"><span className="fld-label">{f.label}</span><LinkPicker value={value} onChange={onChange} />{f.help && <span className="fld-help">{f.help}</span>}</div>;
    case 'looks': return <LooksInput value={value || []} onChange={onChange} />;
    case 'reelsPreview': return <ReelsPreview tag={ctx?.tag} />;
    case 'testimonialsPreview': return <TestimonialsPreview />;
    case 'menutree': return <MenuTree data={ctx || {}} setField={setField} />;
    case 'socials': return <SocialsInput value={value} onChange={onChange} />;
    case 'number': return <Field label={f.label} help={f.help}><input className="fi" type="number" min={f.min ?? 0} max={f.max} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} style={{ maxWidth: 160 }} /></Field>;
    case 'image': return <Field label={f.label} help={f.help}><MediaPicker value={value} onChange={(m) => onChange(m?.url || '')} /></Field>;
    case 'video': return <Field label={f.label} help={f.help}><MediaPicker accept="video" value={value} onChange={(m) => onChange(m?.url || '')} label="Upload video" /></Field>;
    case 'toggle': return <Toggle checked={value !== false} onChange={onChange} label={f.label} hint={f.help} />;
    case 'select': return <Field label={f.label} help={f.help}><select className="fi" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>;
    case 'category': return <Field label={f.label} help={f.help}><select className="fi" value={value ?? ''} onChange={(e) => onChange(e.target.value)}><option value="">— Choose —</option>{cats.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}</select></Field>;
    case 'tags': return <Field label={f.label} help={f.help}><TagsInput value={value} onChange={onChange} /></Field>;
    case 'products': return <div className="fld"><span className="fld-label">{f.label}</span><ProductsInput value={value || []} onChange={onChange} /></div>;
    case 'images': return (
      <div className="fld"><span className="fld-label">{f.label}</span>
        <div className="img-slots">{Array.from({ length: f.max || 3 }, (_, i) => <MediaPicker key={i} value={value?.[i]} onChange={(m) => { const a = [...(value || [])]; a[i] = m?.url || ''; onChange(a); }} large={false} />).map((el, i) => <div key={i}>{el}</div>)}</div>
      </div>
    );
    case 'link': return (
      // button text + where it opens, side by side — no box around it
      <div className="fld">
        <span className="fld-label">{f.label}</span>
        <div className="link-row">
          <input className="fi" value={value?.label ?? ''} onChange={(e) => onChange({ ...(value || {}), label: e.target.value })} placeholder="Button text" aria-label={`${f.label} — text`} />
          <LinkPicker value={value?.url} onChange={(u) => onChange({ ...(value || {}), url: u })} />
        </div>
        {f.help && <span className="fld-help">{f.help}</span>}
      </div>
    );
    case 'group': return (
      <div className="fld">
        <span className="fld-label sub-head">{f.label}</span>
        {f.help && <span className="fld-help">{f.help}</span>}
        <Fields fields={f.fields} data={value || {}} onField={(k, v) => onChange({ ...(value || {}), [k]: v })} />
      </div>
    );
    case 'categoryTiles': return <CategoryTiles value={value || []} onChange={onChange} />;
    case 'reelTag': return <ReelTagSelect value={value} onChange={onChange} label={f.label} help={f.help} />;
    case 'contactLines': return <ContactLines value={value} onChange={onChange} />;
    case 'list': return <ListInput f={f} value={value || []} onChange={onChange} />;
    default: return null;
  }
}

/* fields that need the full width; everything else shares a row */
const WIDE = ['textarea', 'rich', 'list', 'tags', 'products', 'looks', 'reelsPreview', 'testimonialsPreview', 'menutree', 'socials', 'images', 'group', 'link', 'categoryTiles', 'contactLines'];
export function Fields({ fields, data, onField, ctx }) {
  return (
    <div className="sec-grid">
      {fields.map((sf) => (
        <div key={sf.k} className={WIDE.includes(sf.t) ? 'wide' : ''}>
          <FieldInput f={sf} value={data?.[sf.k]} onChange={(v) => onField(sf.k, v)} ctx={ctx || data} setField={onField} />
        </div>
      ))}
    </div>
  );
}

/** Drag-to-reorder for any list (mouse; arrows remain for keyboards / phones). */
function useDragSort(value, onChange) {
  const [from, setFrom] = useState(null);
  const [over, setOver] = useState(null);
  return {
    from, over,
    props: (i) => ({
      draggable: true,
      onDragStart: (e) => { setFrom(i); e.dataTransfer.effectAllowed = 'move'; },
      onDragOver: (e) => { e.preventDefault(); if (over !== i) setOver(i); },
      onDragLeave: () => setOver(null),
      onDrop: (e) => {
        e.preventDefault();
        if (from === null || from === i) { setFrom(null); setOver(null); return; }
        const a = [...value]; const [m] = a.splice(from, 1); a.splice(i, 0, m);
        onChange(a); setFrom(null); setOver(null);
      },
      onDragEnd: () => { setFrom(null); setOver(null); },
    }),
  };
}

function ListInput({ f, value, onChange }) {
  const [open, setOpen] = useState(() => (value.length <= 1 ? 0 : -1));
  const drag = useDragSort(value, onChange);
  const title = (item, i) => (f.item && item?.[f.item]) || `${f.label.replace(/s$/, '')} ${i + 1}`;
  const move = (i, d) => { const a = [...value]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); setOpen(j); };
  const remove = (i) => { if (window.confirm(`Remove “${title(value[i], i)}”?`)) onChange(value.filter((_, j) => j !== i)); };
  const setItem = (i, k, v) => onChange(value.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  // "text + link" lists (menu links, footer links…) are simple one-line rows
  const simple = f.fields.length === 2 && f.fields.some((x) => x.t === 'url') && f.fields.some((x) => x.t === 'text');
  const textF = f.fields.find((x) => x.t === 'text');
  const urlF = f.fields.find((x) => x.t === 'url');
  return (
    <div className="fld">
      <span className="fld-label">{f.label} <em>({value.length}{f.max ? ` of max ${f.max}` : ''})</em>{value.length > 1 && <em style={{ marginLeft: 'auto' }}>drag ⋮⋮ to reorder</em>}</span>
      <div className="rep">
        {value.map((item, i) => (simple ? (
          <div key={i} className={`rep-line ${drag.from === i ? 'is-dragging' : ''} ${drag.over === i && drag.from !== i ? 'drop-before' : ''}`} {...drag.props(i)}>
            <span className="drag-handle" title="Drag to reorder"><Icon name="drag" size={15} /></span>
            <input className="fi" value={item?.[textF.k] ?? ''} onChange={(e) => setItem(i, textF.k, e.target.value)} placeholder={textF.label} aria-label={textF.label} />
            <LinkPicker value={item?.[urlF.k]} onChange={(u) => setItem(i, urlF.k, u)} />
            <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" disabled={f.min && value.length <= f.min} onClick={() => remove(i)} aria-label="Remove"><Icon name="trash" size={13} /></button>
          </div>
        ) : (
          <div key={i} className={`rep-item ${open === i ? 'open' : ''} ${drag.from === i ? 'is-dragging' : ''} ${drag.over === i && drag.from !== i ? 'drop-before' : ''}`} {...drag.props(i)}>
            <div className="rep-item-head" onClick={() => setOpen(open === i ? -1 : i)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(open === i ? -1 : i)}>
              <span className="drag-handle" title="Drag to reorder"><Icon name="drag" size={15} /></span>
              <span className="rep-n">{i + 1}</span>
              {f.fields.find((x) => x.t === 'image') && item?.[f.fields.find((x) => x.t === 'image').k] && <img src={item[f.fields.find((x) => x.t === 'image').k]} alt="" style={{ width: 26, height: 26, borderRadius: 6, objectFit: 'cover' }} />}
              <strong>{title(item, i)}</strong>
              <span className="row" style={{ gap: 2, flexWrap: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                <button type="button" className="ab ab-sm ab-icon ab-ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><Icon name="chevronUp" size={14} /></button>
                <button type="button" className="ab ab-sm ab-icon ab-ghost" disabled={i === value.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><Icon name="chevronDown" size={14} /></button>
                <button type="button" className="ab ab-sm ab-icon ab-ghost" onClick={() => { onChange([...value.slice(0, i + 1), clone(item), ...value.slice(i + 1)]); setOpen(i + 1); }} disabled={f.max && value.length >= f.max} aria-label="Duplicate" title="Duplicate"><Icon name="copy" size={13} /></button>
                <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" disabled={f.min && value.length <= f.min} onClick={() => remove(i)} aria-label="Remove"><Icon name="trash" size={13} /></button>
              </span>
              <Icon name={open === i ? 'chevronUp' : 'chevronDown'} size={15} />
            </div>
            {open === i && (
              <div className="rep-item-body" draggable={false} onDragStart={(e) => e.stopPropagation()}>
                <Fields fields={f.fields} data={item} onField={(k, v) => setItem(i, k, v)} />
              </div>
            )}
          </div>
        )))}
      </div>
      {(!f.max || value.length < f.max) && (
        <button type="button" className="ab ab-sm" style={{ justifySelf: 'start', borderStyle: 'dashed' }} onClick={() => { onChange([...value, blankFor(f.fields)]); setOpen(value.length); }}>
          <Icon name="plus" size={13} /> {f.add || 'Add'}
        </button>
      )}
    </div>
  );
}

/* ---------------- the editor ---------------- */
export default function ContentEditor({ contentKey, withSeo = true }) {
  const page = ALL[contentKey];
  const [data, setData] = useState(null);
  const [seo, setSeo] = useState({});
  const [saved, setSaved] = useState(null);
  const [meta, setMeta] = useState({});
  const [active, setActive] = useState(page?.sections[0]?.id || 'seo');
  const [busy, setBusy] = useState(false);
  const refs = useRef({});
  const lock = useRef(0);
  useEffect(() => {
    if (!data) return undefined;
    const onScroll = () => {
      if (Date.now() - lock.current < 900) return; // ignore the smooth-scroll after a click
      const ids = Object.keys(refs.current).filter((k) => refs.current[k]);
      let cur = ids[0];
      ids.forEach((k) => { if (refs.current[k].getBoundingClientRect().top < 140) cur = k; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [Boolean(data)]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setData(null);
    api.get(`/content/${contentKey}`).then((r) => {
      const d = merge(clone(page.defaults), r.data.data);
      setData(d); setSeo(r.data.seo || {});
      setSaved(JSON.stringify({ d, s: r.data.seo || {} }));
      setMeta({ updatedAt: r.data.updatedAt });
    }).catch((e) => toast.error(errMsg(e)));
  }, [contentKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = data && saved !== JSON.stringify({ d: data, s: seo });
  useEffect(() => {
    if (!dirty) return undefined;
    const f = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [dirty]);

  if (!page) return <p>Unknown page.</p>;
  if (!data) return <Loader />;

  const save = async () => {
    setBusy(true);
    try {
      const { data: doc } = await api.put(`/admin/content/${contentKey}`, { data, ...(withSeo && { seo }) });
      setSaved(JSON.stringify({ d: data, s: seo }));
      setMeta({ updatedAt: doc.updatedAt });
      invalidateContent(contentKey);
      toast.success('Saved — live on the website');
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (!window.confirm(`Put “${page.label}” back to the original text and pictures? Your edits on this page are removed.`)) return;
    try {
      await api.delete(`/admin/content/${contentKey}`);
      invalidateContent(contentKey);
      setData(clone(page.defaults)); setSeo({}); setSaved(JSON.stringify({ d: clone(page.defaults), s: {} }));
      toast.success('Restored to the original');
    } catch (e) { toast.error(errMsg(e)); }
  };
  const go = (id) => { lock.current = Date.now(); setActive(id); refs.current[id]?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  // section data lives at data[section.id] when the section's fields are nested, else on the root
  const isPlain = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const isRoot = (sec) => !isPlain(page.defaults[sec.id]) || sec.fields.some((f) => f.k === sec.id);
  const getSec = (sec) => (isRoot(sec) ? data : data[sec.id] || {});
  const setSec = (sec, k, v) => setData((d) => (isRoot(sec) ? { ...d, [k]: v } : { ...d, [sec.id]: { ...(d[sec.id] || {}), [k]: v } }));
  const navItems = [...page.sections, ...(withSeo ? [{ id: 'seo', label: 'Google & sharing', icon: 'globe' }] : [])];

  return (
    <div>
      <div className="pe">
        <nav className="pe-nav" aria-label="Sections">
          {navItems.map((s, i) => (
            <button key={s.id} type="button" className={active === s.id ? 'on' : ''} onClick={() => go(s.id)}>
              <span className="pe-n">{s.id === 'seo' ? <Icon name="globe" size={11} /> : i + 1}</span>{s.label}
              {getSec(s)?.show === false && s.id !== 'seo' && <em>hidden</em>}
            </button>
          ))}
        </nav>
        <div className="stack" style={{ gap: 16 }}>
          {page.seoOnly && <HelpBox>This page's layout comes from your products and settings. Here you can set how it appears on Google and when shared.</HelpBox>}
          {page.sections.map((sec, i) => (
            <div key={sec.id} ref={(el) => { refs.current[sec.id] = el; }} className="pe-sec">
              <Card title={`${i + 1}. ${sec.label}`} sub={sec.help}>
                <Fields fields={sec.fields} data={getSec(sec)} onField={(k, v) => setSec(sec, k, v)} />
              </Card>
            </div>
          ))}
          {withSeo && (
            <div ref={(el) => { refs.current.seo = el; }} className="pe-sec">
              <Card title="Google & sharing" icon="globe" sub="How this page appears in Google search and when shared on WhatsApp / social media. Leave empty to use the defaults.">
                <SeoFields value={seo} onChange={setSeo} path={page.path || '/'} fallbackTitle={page.label} fallbackDescription={page.blurb} />
              </Card>
            </div>
          )}
        </div>
      </div>
      <div className="savebar">
        <span className="grow">{dirty ? <span className="dirty">● Unsaved changes</span> : meta.updatedAt ? `Saved · last edited ${ago(meta.updatedAt)}` : 'Showing the original content — nothing edited yet'}</span>
        {page.path && <a className="ab" href={page.path} target="_blank" rel="noreferrer"><Icon name="external" size={14} /> View page</a>}
        {meta.updatedAt && <button type="button" className="ab ab-ghost" onClick={reset}><Icon name="refresh" size={14} /> Restore original</button>}
        <button type="button" className="ab ab-primary" onClick={save} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save & publish'}</button>
      </div>
    </div>
  );
}
