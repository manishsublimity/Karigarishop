import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, Field, Toggle, HelpBox, Dialog, SeoFields, HexInput } from './kit';

const MAX_IMAGES = 8;
const MAX_MB = 5;
const MAX_VIDEOS = 4;
const SIZE_HINT = { XS: 'Extra small', S: 'Small', M: 'Medium', L: 'Large', XL: 'Extra large', XXL: 'Double XL', '3XL': 'Triple XL', 'Free Size': 'One size', Custom: 'To measure' };

const EMPTY = {
  name: '', description: '', price: '', mrp: '', category: '', subCategory: '', fabric: '', color: '', sku: '',
  lowStockThreshold: 5, isFeatured: false, isNewArrival: false, isViral: false, onRunway: false, isActive: true,
  seo: { title: '', description: '', keywords: '' },
};

/**
 * Shows only the chosen colour / fabric. "Change" opens a searchable list (with swatches);
 * typing a new name offers "+ Add" which saves it to the shared list.
 */
function OptionSelect({ label, value, onChange, options, onAdd, swatch, manageTo }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [hex, setHex] = useState('#888888');
  const ref = useRef();
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  const names = options.map((o) => (typeof o === 'string' ? { name: o } : o));
  const cur = names.find((o) => o.name === value);
  const list = names.filter((o) => !q || o.name.toLowerCase().includes(q.toLowerCase()));
  const exact = names.some((o) => o.name.toLowerCase() === q.trim().toLowerCase());
  const pick = (n) => { onChange(n); setOpen(false); setQ(''); };
  return (
    <div className="fld" ref={ref} style={{ position: 'relative' }}>
      <span className="fld-label">{label}{manageTo && <Link to={manageTo} className="alink small" style={{ marginLeft: 'auto' }}>Manage list</Link>}</span>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        {value ? (
          <span className="chip2 on" style={{ cursor: 'default' }}>
            {swatch && <span className="sw" style={{ background: cur?.hex || '#ccc' }} />}{value}
            <button type="button" onClick={() => onChange('')} aria-label={`Remove ${label}`}><Icon name="close" size={12} /></button>
          </span>
        ) : <span className="muted small">Not chosen</span>}
        <button type="button" className="ab ab-sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{value ? 'Change' : `Choose ${label.toLowerCase()}`} <Icon name="chevronDown" size={13} /></button>
      </div>
      {open && (
        <div className="opt-pop">
          <div className="search-in"><Icon name="search" size={14} /><input className="fi" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search or type a new ${label.toLowerCase()}…`} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0] && (exact || !q.trim())) pick(list[0].name); else if (q.trim()) onAdd(q.trim(), hex).then(() => pick(q.trim())); } if (e.key === 'Escape') setOpen(false); }} /></div>
          <div className="opt-list">
            {list.map((o) => (
              <button type="button" key={o.name} className={`opt-row ${o.name === value ? 'on' : ''}`} onClick={() => pick(o.name)}>
                {swatch && <span className="sw" style={{ background: o.hex }} />}<span>{o.name}</span>{o.name === value && <Icon name="check" size={14} />}
              </button>
            ))}
            {!list.length && !q && <p className="muted small" style={{ padding: 8 }}>No {label.toLowerCase()}s yet.</p>}
          </div>
          {q.trim() && !exact && (
            <div className="row" style={{ padding: 8, borderTop: '1px solid var(--a-line-2)', flexWrap: 'nowrap' }}>
              {swatch && <HexInput value={hex} onChange={setHex} label="New colour" />}
              <button type="button" className="ab ab-sm ab-dark" style={{ flex: 1 }} onClick={() => onAdd(q.trim(), hex).then(() => pick(q.trim()))}><Icon name="plus" size={13} /> Add “{q.trim()}”</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Stepper({ value, onChange, label }) {
  const n = Number(value) || 0;
  return (
    <span className="stepper">
      <button type="button" onClick={() => onChange(Math.max(0, n - 1))} aria-label={`One less ${label}`}><Icon name="minus" size={14} /></button>
      <input type="number" min="0" value={value} onChange={(e) => onChange(e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0))} aria-label={`${label} stock`} />
      <button type="button" onClick={() => onChange(n + 1)} aria-label={`One more ${label}`}><Icon name="plus" size={14} /></button>
    </span>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const fileInput = useRef();
  const videoInput = useRef();

  const [meta, setMeta] = useState({ categories: [], categoryTree: [], sizes: [], colorOptions: [], fabricOptions: [] });
  const [form, setForm] = useState(EMPTY);
  const [stock, setStock] = useState({});
  const [images, setImages] = useState([]); // { key, url, existing?, file? } in display order
  const [removed, setRemoved] = useState([]);
  const [dragKey, setDragKey] = useState(null);
  const [videos, setVideos] = useState([]);
  const [removedVideos, setRemovedVideos] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);
  const [videoLinks, setVideoLinks] = useState([]);
  const [ytInput, setYtInput] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [progress, setProgress] = useState(null);
  const [newType, setNewType] = useState(null);
  const [cloudinaryReady, setCloudinaryReady] = useState(true);
  const [slug, setSlug] = useState('');
  const [dirty, setDirty] = useState(false);

  const loadMeta = () => api.get('/products/meta').then((r) => { setMeta(r.data); setForm((f) => (f.category ? f : { ...f, category: r.data.categories[0] || '' })); });
  useEffect(() => {
    loadMeta();
    api.get('/admin/system').then((r) => {
      setCloudinaryReady(r.data.cloudinary);
      // a gentle heads-up once per session instead of a permanent banner
      try {
        if (!r.data.cloudinary && !sessionStorage.getItem('cld-hint')) {
          sessionStorage.setItem('cld-hint', '1');
          toast('Photos are saved on this server for now. Add Cloudinary keys in backend/.env for the live site.', { icon: 'ℹ️', duration: 6000 });
        }
      } catch { /* private mode */ }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api.get(`/products/${id}`)
      .then(({ data: p }) => {
        setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? EMPTY[k]])));
        setStock(Object.fromEntries(p.sizes.map((s) => [s.size, s.stock])));
        setImages(p.images.map((im) => ({ key: im.public_id, url: im.url, existing: true })));
        setVideos(p.videos || []);
        setSlug(p.slug);
      })
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  useEffect(() => {
    if (!dirty) return undefined;
    const f = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [dirty]);

  const imagesRef = useRef(images);
  imagesRef.current = images;
  useEffect(() => () => imagesRef.current.forEach((im) => im.file && URL.revokeObjectURL(im.url)), []);

  const set = (k) => (v) => { setDirty(true); setForm((f) => ({ ...f, [k]: v?.target ? (v.target.type === 'checkbox' ? v.target.checked : v.target.value) : v })); };
  const types = meta.categoryTree.find((t) => t.name === form.category)?.subCategories || [];
  const live = images.filter((im) => !removed.includes(im.key));
  const videoCount = videos.length - removedVideos.length + videoFiles.length + videoLinks.length;
  const totalStock = Object.values(stock).reduce((a, n) => a + (Number(n) || 0), 0);
  const discount = form.mrp && form.price && Number(form.mrp) > Number(form.price) ? Math.round((1 - form.price / form.mrp) * 100) : 0;

  const addFiles = (list) => {
    const ok = Array.from(list).filter((f) => {
      if (!f.type.startsWith('image/')) { toast.error(`${f.name}: not an image`); return false; }
      if (f.size > MAX_MB * 1048576) { toast.error(`${f.name}: bigger than ${MAX_MB}MB`); return false; }
      return true;
    });
    const room = MAX_IMAGES - live.length;
    if (ok.length > room) toast.error(`A product can have up to ${MAX_IMAGES} photos`);
    setImages((prev) => [...prev, ...ok.slice(0, Math.max(0, room)).map((file, i) => ({ key: `new-${Date.now()}-${i}`, url: URL.createObjectURL(file), file }))]);
    setDirty(true);
  };
  const removeImage = (im) => {
    setDirty(true);
    if (im.existing) setRemoved((r) => (r.includes(im.key) ? r.filter((x) => x !== im.key) : [...r, im.key]));
    else { URL.revokeObjectURL(im.url); setImages((prev) => prev.filter((x) => x.key !== im.key)); }
  };
  const makeCover = (im) => { setDirty(true); setImages((prev) => [im, ...prev.filter((x) => x.key !== im.key)]); };
  const onDrop = (target) => {
    if (!dragKey || dragKey === target.key) return;
    setImages((prev) => {
      const from = prev.findIndex((x) => x.key === dragKey);
      const to = prev.findIndex((x) => x.key === target.key);
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
    setDirty(true);
  };

  const toggleSize = (size) => { setDirty(true); setStock((s) => { const n = { ...s }; if (size in n) delete n[size]; else n[size] = 0; return n; }); };
  const setSizeStock = (size, v) => { setDirty(true); setStock((s) => ({ ...s, [size]: v })); };

  const addOption = async (kind, name, hex) => {
    try {
      const { data: s } = await api.get('/admin/settings');
      if (kind === 'color') {
        if (!(s.colors || []).some((c) => c.name.toLowerCase() === name.toLowerCase())) await api.put('/admin/settings', { colors: [...(s.colors || []), { name, hex }] });
      } else if (!(s.fabrics || []).some((f) => f.toLowerCase() === name.toLowerCase())) await api.put('/admin/settings', { fabrics: [...(s.fabrics || []), name] });
      toast.success(`“${name}” added to the list`);
      await loadMeta();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const submit = async (e) => {
    e?.preventDefault();
    if (!form.name.trim()) return toast.error('Give the product a name');
    if (!form.price) return toast.error('Add the selling price');
    if (!live.length) return toast.error('Add at least one photo');
    if (!Object.keys(stock).length) return toast.error('Tick at least one size in “Sizes & stock”');
    if (form.mrp && Number(form.mrp) < Number(form.price)) return toast.error('MRP should be the same or higher than the selling price');

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v)));
    fd.append('sizes', JSON.stringify(meta.sizes.filter((s) => s in stock).map((size) => ({ size, stock: Number(stock[size]) || 0 }))));
    if (removed.length) fd.append('removeImages', JSON.stringify(removed));
    const newOnes = live.filter((im) => im.file);
    newOnes.forEach((im) => fd.append('images', im.file));
    fd.append('imageOrder', JSON.stringify(live.map((im) => (im.file ? `file:${newOnes.indexOf(im)}` : im.key))));
    videoFiles.forEach((file) => fd.append('videos', file));
    if (videoLinks.length) fd.append('videoLinks', JSON.stringify(videoLinks));
    if (removedVideos.length) fd.append('removeVideos', JSON.stringify(removedVideos));

    setProgress(0);
    try {
      const cfg = { onUploadProgress: (ev) => ev.total && setProgress(Math.round((ev.loaded / ev.total) * 100)) };
      const { data } = isEdit ? await api.put(`/products/${id}`, fd, cfg) : await api.post('/products', fd, cfg);
      setDirty(false);
      toast.success(isEdit ? 'Changes saved' : 'Product published');
      navigate(isEdit ? '/admin/products' : `/admin/products/${data._id}/edit`, { replace: !isEdit });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setProgress(null);
    }
    return undefined;
  };

  const steps = useMemo(() => [
    { done: Boolean(form.name && form.price), label: 'Name & price' },
    { done: live.length > 0, label: 'Photos' },
    { done: Object.keys(stock).length > 0, label: 'Sizes' },
    { done: Boolean(form.category), label: 'Category' },
  ], [form.name, form.price, form.category, live.length, stock]);

  if (loading) return <Loader />;
  const busy = progress !== null;
  const saveLabel = busy ? (progress < 100 ? `Uploading ${progress}%` : 'Saving…') : isEdit ? 'Save changes' : 'Publish product';

  return (
    <>
      <form onSubmit={submit} className="adm-form">
        <PageHead
          back={{ to: '/admin/products', label: 'All products' }}
          title={isEdit ? form.name || 'Edit product' : 'Add a new product'}
          sub={<span className="steps-inline">{steps.map((st) => <span key={st.label} className={st.done ? 'done' : ''}><Icon name={st.done ? 'check' : 'chevronRight'} size={12} /> {st.label}</span>)}</span>}
          actions={<>
            {isEdit && slug && <a className="ab" href={`/product/${slug}`} target="_blank" rel="noreferrer"><Icon name="external" size={15} /> View in shop</a>}
            <button className="ab ab-primary" disabled={busy}>{saveLabel}</button>
          </>}
        />


        <div className="pf-layout">
          <div className="pf-main">
            <Card title="Product details" icon="edit">
              <div className="stack">
                <div className="pf-name">
                  <Field label="Product name"><input value={form.name} onChange={set('name')} placeholder="e.g. Maroon silk lehenga with zari work" required /></Field>
                  <Field label="SKU / code" optional><input value={form.sku} onChange={set('sku')} placeholder="KR-LEH-014" /></Field>
                </div>
                <Field label="Description" optional help="Fabric, work, fit, what's included and wash care. Short paragraphs read best.">
                  <textarea rows={5} value={form.description} onChange={set('description')} />
                </Field>
              </div>
            </Card>

            <Card title="Price" icon="tag">
              <div className="fgrid-3">
                <Field label="Selling price"><span className="prefix-in"><span>₹</span><input type="number" min="0" step="1" value={form.price} onChange={set('price')} required /></span></Field>
                <Field label="MRP" optional><span className="prefix-in"><span>₹</span><input type="number" min="0" step="1" value={form.mrp} onChange={set('mrp')} /></span></Field>
                <div className="fld"><span className="fld-label">Customer sees</span><div className="price-preview">{form.price ? <><strong>{inr(form.price)}</strong>{discount > 0 && <><s>{inr(form.mrp)}</s><span className="badge green plain">{discount}% off</span></>}</> : <span className="muted small">Add a price</span>}</div></div>
              </div>
            </Card>

            <Card title="Category, colour & fabric" icon="layers" actions={<Link to="/admin/categories" className="alink small">Manage categories</Link>}>
              <div className="stack">
                <div className="fgrid">
                  <Field label="Category">
                    <select value={form.category} onChange={(e) => { set('category')(e.target.value); set('subCategory')(''); }}>
                      {meta.categories.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                  <Field label="Sub-category" optional>
                    <select value={form.subCategory} onChange={(e) => (e.target.value === '__new' ? setNewType('') : set('subCategory')(e.target.value))}>
                      <option value="">— Choose a sub-category —</option>
                      {types.map((t) => <option key={t}>{t}</option>)}
                      {form.subCategory && !types.includes(form.subCategory) && <option>{form.subCategory}</option>}
                      <option value="__new">+ Add a new sub-category…</option>
                    </select>
                  </Field>
                </div>
                <div className="fgrid">
                  <OptionSelect label="Colour" swatch value={form.color} onChange={set('color')} options={meta.colorOptions} onAdd={(n, hex) => addOption('color', n, hex)} manageTo="/admin/colours" />
                  <OptionSelect label="Fabric" value={form.fabric} onChange={set('fabric')} options={meta.fabricOptions} onAdd={(n) => addOption('fabric', n)} manageTo="/admin/fabrics" />
                </div>
              </div>
            </Card>

            <Card title="Sizes & stock" icon="box" sub="Tick the sizes you sell and set how many pieces you have of each." actions={<span className="badge plain">{totalStock} pieces</span>}>
              <div className="size-grid2">
                {meta.sizes.map((s) => {
                  const on = s in stock;
                  return (
                    <div key={s} className={`size-box ${on ? 'on' : ''}`}>
                      <label className="size-box-top">
                        <input type="checkbox" className="chk" checked={on} onChange={() => toggleSize(s)} />
                        <span><strong>{s}</strong><em>{SIZE_HINT[s]}</em></span>
                      </label>
                      {on ? <Stepper value={stock[s]} onChange={(v) => setSizeStock(s, v)} label={s} /> : <span className="size-off">Not sold</span>}
                    </div>
                  );
                })}
              </div>
              <div className="stock-total">
                <span>Alert me when total stock is at or below</span>
                <input className="fi" type="number" min="0" style={{ width: 80, height: 34 }} value={form.lowStockThreshold} onChange={set('lowStockThreshold')} aria-label="Low stock alert" />
              </div>
            </Card>

            <Card title="Visibility & home page" icon="sparkle">
              <div className="toggle-grid">
                <Toggle checked={form.isActive} onChange={set('isActive')} label="Show in shop" hint={form.isActive ? 'Customers can see and buy it' : 'Hidden — only you can see it'} />
                <Toggle checked={form.isNewArrival} onChange={set('isNewArrival')} label="New arrival" hint="“New arrivals” tab & menu" />
                <Toggle checked={form.isFeatured} onChange={set('isFeatured')} label="Most popular" hint="“Most popular” tab" />
                <Toggle checked={form.isViral} onChange={set('isViral')} label="Viral / trending" hint="“Viral now” tab & Trending link" />
                <Toggle checked={form.onRunway} onChange={set('onRunway')} label="Studio photo (white background)" hint="Can be used in the banner looks" />
              </div>
            </Card>

            <Card title="Search engine listing" icon="globe" sub="Optional — how this product looks on Google. Leave empty and we use the name & description.">
              <SeoFields value={form.seo} onChange={set('seo')} path={`/product/${slug || 'new-product'}`} fallbackTitle={form.name ? `${form.name} — Karigari` : ''} fallbackDescription={form.description?.slice(0, 155)} showImage={false} showNoindex={false} />
            </Card>
          </div>

          <aside className="pf-side">
            <Card title="Photos" icon="image" sub={`${live.length}/${MAX_IMAGES} · drag to reorder · first photo = cover`}>
              <div className="stack">
                <div
                  className="drop"
                  role="button"
                  tabIndex={0}
                  onClick={() => live.length < MAX_IMAGES && fileInput.current.click()}
                  onKeyDown={(e) => e.key === 'Enter' && fileInput.current.click()}
                  onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('over'); }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('over')}
                  onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove('over'); if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); }}
                >
                  <Icon name="upload" size={22} />
                  <strong>Upload photos</strong>
                  <span className="small">Click or drag here · JPG, PNG, WEBP · up to {MAX_MB}MB</span>
                  <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
                </div>
                {images.length > 0 && (
                  <div className="img-grid">
                    {images.map((im) => {
                      const gone = removed.includes(im.key);
                      const isCover = !gone && live[0]?.key === im.key;
                      return (
                        <div key={im.key} className={`img-tile ${isCover ? 'cover' : ''} ${gone ? 'gone' : ''}`} draggable={!gone}
                          onDragStart={() => setDragKey(im.key)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); onDrop(im); }} onDragEnd={() => setDragKey(null)}>
                          <img src={im.url} alt="" />
                          {isCover ? <span className="it-tag">Cover</span> : im.file ? <span className="it-tag new">New</span> : null}
                          <div className="it-acts">
                            {!gone && !isCover && <button type="button" title="Make cover photo" aria-label="Make cover photo" onClick={() => makeCover(im)}><Icon name="star" size={13} /></button>}
                            <button type="button" title={gone ? 'Undo' : 'Remove'} aria-label={gone ? 'Undo remove' : 'Remove photo'} onClick={() => removeImage(im)}><Icon name={gone ? 'return' : 'trash'} size={13} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>

            <Card title="Videos" icon="video" sub={`Optional · ${videoCount}/${MAX_VIDEOS} · try-on, close-up or making-of`}>
              <div className="stack">
                <button type="button" className="drop" style={{ padding: 14 }} onClick={() => videoInput.current.click()} disabled={videoCount >= MAX_VIDEOS}>
                  <Icon name="video" size={20} /><strong>Upload a video</strong><span className="small">MP4, WEBM or MOV · up to 60MB</span>
                </button>
                <input ref={videoInput} type="file" accept="video/mp4,video/webm,video/quicktime" multiple hidden onChange={(e) => {
                  const picked = Array.from(e.target.files).filter((f) => (f.size > 60 * 1048576 ? (toast.error(`${f.name}: bigger than 60MB`), false) : true));
                  setVideoFiles((p) => [...p, ...picked.slice(0, Math.max(0, MAX_VIDEOS - videoCount))]);
                  setDirty(true);
                  e.target.value = '';
                }} />
                {videos.map((v) => {
                  const gone = removedVideos.includes(v.public_id);
                  return (
                    <div key={v.public_id} className="vid-row" style={{ opacity: gone ? 0.45 : 1 }}>
                      <Icon name={v.kind === 'youtube' ? 'youtube' : 'video'} size={17} />
                      <a className="grow alink" href={v.url} target="_blank" rel="noreferrer">{v.kind === 'youtube' ? 'YouTube video' : 'Uploaded video'}</a>
                      <button type="button" className="ab ab-sm ab-ghost" onClick={() => { setDirty(true); setRemovedVideos((r) => (gone ? r.filter((x) => x !== v.public_id) : [...r, v.public_id])); }}>{gone ? 'Undo' : 'Remove'}</button>
                    </div>
                  );
                })}
                {videoFiles.map((f, i) => (
                  <div key={f.name + i} className="vid-row"><Icon name="video" size={17} /><span className="grow">{f.name} <span className="muted small">{(f.size / 1048576).toFixed(1)} MB · new</span></span>
                    <button type="button" className="ab ab-sm ab-ghost" onClick={() => setVideoFiles((p) => p.filter((_, j) => j !== i))}>Remove</button></div>
                ))}
                {videoLinks.map((l) => (
                  <div key={l} className="vid-row"><Icon name="youtube" size={17} /><span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{l}</span>
                    <button type="button" className="ab ab-sm ab-ghost" onClick={() => setVideoLinks((p) => p.filter((x) => x !== l))}>Remove</button></div>
                ))}
                <div className="row" style={{ flexWrap: 'nowrap' }}>
                  <input className="fi" value={ytInput} onChange={(e) => setYtInput(e.target.value)} placeholder="…or paste a YouTube link" aria-label="YouTube link" />
                  <button type="button" className="ab" disabled={!ytInput.trim() || videoCount >= MAX_VIDEOS} onClick={() => {
                    const v = ytInput.trim();
                    if (!/(youtube\.com\/(watch\?|shorts\/)|youtu\.be\/)/.test(v)) return toast.error('That is not a YouTube link');
                    setVideoLinks((p) => [...p, v]); setYtInput(''); setDirty(true);
                    return undefined;
                  }}>Add</button>
                </div>
              </div>
            </Card>
          </aside>
        </div>

        <div className="savebar">
          <span className="grow">{dirty ? <span className="dirty">● Unsaved changes</span> : isEdit ? 'No changes yet' : 'Fill the details, then publish'}</span>
          <button type="button" className="ab" onClick={() => navigate('/admin/products')}>Cancel</button>
          <button className="ab ab-primary" disabled={busy}>{saveLabel}</button>
        </div>
      </form>

      <Dialog
        open={newType !== null}
        onClose={() => setNewType(null)}
        title={`New sub-category in ${form.category}`}
        onSubmit={() => { if (newType.trim()) { set('subCategory')(newType.trim()); setNewType(null); } }}
        footer={<><button type="button" className="ab" onClick={() => setNewType(null)}>Cancel</button><button className="ab ab-primary">Use this type</button></>}
      >
        <Field label="Sub-category name" help="It is added to the category when you save the product.">
          <input className="fi" autoFocus value={newType || ''} onChange={(e) => setNewType(e.target.value)} placeholder="e.g. Sharara set" />
        </Field>
      </Dialog>
    </>
  );
}
