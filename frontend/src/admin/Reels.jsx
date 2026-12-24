import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { PageHead, Card, Badge, Toggle, Dialog, Field, Empty, HelpBox, useSelection, Check, plural } from './kit';
import { ProductPick } from './editorFields';

const EMPTY = { title: '', handle: '@karigari', badge: '', tags: '', link: '', videoUrl: '', posterUrl: '', product: '', active: true, order: 0 };
const BADGES = ['Trending', 'Viral', 'Celebrity', 'Influencer', 'Customer', 'New', 'Behind the seams'];
const KIND = { file: 'Uploaded', youtube: 'YouTube', instagram: 'Instagram' };

export default function Reels() {
  const [list, setList] = useState(null);
  const [products, setProducts] = useState([]);
  const [edit, setEdit] = useState(null);
  const [video, setVideo] = useState(null);
  const [poster, setPoster] = useState(null);
  const [progress, setProgress] = useState(null);
  const [pq, setPq] = useState('');
  const videoRef = useRef();
  const posterRef = useRef();

  const load = () => api.get('/admin/reels').then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => {
    load();
    api.get('/admin/products', { params: { limit: 500 } }).then((r) => setProducts(r.data.products || [])).catch(() => {});
  }, []);

  const open = (r) => {
    setVideo(null); setPoster(null); setPq('');
    setEdit(r ? { ...EMPTY, ...r, tags: (r.tags || []).join(', '), product: r.product?._id || '', videoUrl: r.video?.kind !== 'file' || /^url:/.test(r.video?.public_id || '') ? r.video?.url : '', posterUrl: '' } : { ...EMPTY, order: list?.length || 0 });
  };
  const save = async () => {
    const fd = new FormData();
    ['title', 'handle', 'badge', 'tags', 'link', 'product', 'active', 'order'].forEach((k) => fd.append(k, String(edit[k] ?? '')));
    if (!video && edit.videoUrl) fd.append('videoUrl', edit.videoUrl);
    if (video) fd.append('video', video);
    if (poster) fd.append('photo', poster);
    setProgress(0);
    try {
      const cfg = { onUploadProgress: (ev) => ev.total && setProgress(Math.round((ev.loaded / ev.total) * 100)) };
      if (edit._id) await api.put(`/admin/reels/${edit._id}`, fd, cfg); else await api.post('/admin/reels', fd, cfg);
      toast.success('Saved'); setEdit(null); load();
    } catch (err) { toast.error(errMsg(err)); } finally { setProgress(null); }
  };
  const patch = async (r, fields) => {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v)));
    try { await api.put(`/admin/reels/${r._id}`, fd); } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (r) => {
    if (!window.confirm(`Delete the reel "${r.title}"?`)) return;
    try { await api.delete(`/admin/reels/${r._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const move = async (i, dir) => {
    const arr = [...list];
    const j = i + dir;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    setList(arr);
    await Promise.all(arr.map((r, k) => (r.order !== k ? patch(r, { order: k }) : null)));
    load();
  };
  const set = (k) => (e) => setEdit((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const sel = useSelection(list);
  const bulkDelete = async () => {
    if (!window.confirm(`Delete ${plural(sel.count, 'reel')}?`)) return;
    try { const { data } = await api.post('/admin/reels/bulk-delete', { ids: sel.list() }); toast.success(data.message); sel.clear(); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHead
        title="Reels"
        sub="Short videos for the “Seen on the feed” section of the home page — styling clips, customer moments, celebrities wearing your pieces. Link a product so people can shop it."
        actions={<button className="ab ab-primary" onClick={() => open(null)}><Icon name="plus" size={15} /> Add reel</button>}
      />
      <HelpBox>The order here is the order on the website (top = first). Use the arrows to move a reel. Paste a YouTube / Instagram link, or upload the video file.</HelpBox>
      {sel.count > 0 && (
        <div className="bulkbar"><strong>{plural(sel.count, 'reel')} selected</strong>
          <button className="ab ab-danger" onClick={bulkDelete}><Icon name="trash" size={14} /> Delete</button>
          <button className="ab" style={{ marginLeft: 'auto' }} onClick={sel.clear}>Clear</button>
        </div>
      )}
      <Card pad={false}>
        {!list ? <Loader /> : list.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th className="w-chk"><Check checked={sel.all} indeterminate={sel.some} onChange={sel.toggleAll} label="Select all" /></th><th style={{ width: 70 }}>Order</th><th>Reel</th><th>Video</th><th>Shop the look</th><th>On site</th><th /></tr></thead>
              <tbody>
                {list.map((r, i) => (
                  <tr key={r._id} className={`${r.active ? '' : 'off'} ${sel.has(r._id) ? 'sel' : ''}`}>
                    <td className="w-chk"><Check checked={sel.has(r._id)} onChange={() => sel.toggle(r._id)} label={`Select ${r.title}`} /></td>
                    <td>
                      <div className="row" style={{ gap: 2, flexWrap: 'nowrap' }}>
                        <span className="muted small" style={{ width: 16 }}>{i + 1}</span>
                        <button className="ab ab-sm ab-icon ab-ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up"><Icon name="chevronUp" size={14} /></button>
                        <button className="ab ab-sm ab-icon ab-ghost" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><Icon name="chevronDown" size={14} /></button>
                      </div>
                    </td>
                    <td>
                      <span className="cell-main">
                        <img className="thumb" style={{ width: 44, height: 70 }} src={r.poster?.url || sized(r.product?.images?.[0]?.url, 120)} alt="" />
                        <span><strong>{r.title}</strong><span className="muted">{r.handle}</span>{(r.badge || r.tags?.length > 0) && <div className="row" style={{ marginTop: 4, gap: 4 }}>{r.badge && <Badge tone="accent" plain>{r.badge}</Badge>}{(r.tags || []).map((t) => <Badge key={t} tone="" plain>#{t}</Badge>)}</div>}</span>
                      </span>
                    </td>
                    <td><Badge tone="" plain>{KIND[r.video?.kind] || 'Video'}</Badge>{r.isSample && <div style={{ marginTop: 4 }}><Badge tone="amber" plain>Demo</Badge></div>}</td>
                    <td>{r.product ? <span className="cell-main" style={{ minWidth: 0 }}><img className="thumb sq" style={{ width: 34, height: 34 }} src={sized(r.product.images?.[0]?.url, 80)} alt="" /><span><strong style={{ fontWeight: 500 }}>{r.product.name}</strong><span className="muted">{inr(r.product.price)}</span></span></span> : <span className="muted">—</span>}</td>
                    <td><Toggle checked={r.active} onChange={(v) => { setList((l) => l.map((x) => (x._id === r._id ? { ...x, active: v } : x))); patch(r, { active: v }); }} /></td>
                    <td className="act">
                      <a className="ab ab-sm ab-icon ab-ghost" href={r.video?.url} target="_blank" rel="noreferrer" aria-label="Watch"><Icon name="play" size={14} /></a>
                      <button className="ab ab-sm" onClick={() => open(r)}><Icon name="edit" size={13} /> Edit</button>
                      <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(r)} aria-label="Delete"><Icon name="trash" size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="flame" title="No reels yet" action={<button className="ab ab-primary" onClick={() => open(null)}>Add the first reel</button>} />}
      </Card>

      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} wide title={edit?._id ? 'Edit reel' : 'Add a reel'} onSubmit={save}
        footer={<><button type="button" className="ab" onClick={() => setEdit(null)}>Cancel</button><button className="ab ab-primary" disabled={progress !== null}>{progress !== null ? `Uploading ${progress}%` : 'Save'}</button></>}>
        {edit && (
          <>
            <div className="fgrid">
              <Field label="Title" className="span-2"><input className="fi" value={edit.title} onChange={set('title')} required placeholder="e.g. Sangeet night in our mirror-work lehenga" /></Field>
              <Field label="Handle" optional><input className="fi" value={edit.handle} onChange={set('handle')} placeholder="@karigari.jaipur" /></Field>
              <Field label="Badge" optional>
                <select className="fi" value={edit.badge} onChange={set('badge')}><option value="">None</option>{BADGES.map((b) => <option key={b}>{b}</option>)}</select>
              </Field>
              <Field label="Tags" optional className="span-2" help="Comma separated — e.g. a celebrity’s name, Wedding, Men. Visitors can filter reels by tag on the home page.">
                <input className="fi" value={edit.tags} onChange={set('tags')} placeholder="e.g. Kiara Advani, Wedding, Women" />
              </Field>
            </div>
            <Field label="Video" help="YouTube or Instagram reel link, a direct .mp4 link — or upload the file (max 60MB).">
              <input className="fi" value={edit.videoUrl} onChange={set('videoUrl')} placeholder="https://www.instagram.com/reel/…" disabled={Boolean(video)} />
              <div className="row">
                <button type="button" className="ab" onClick={() => videoRef.current.click()}><Icon name="upload" size={14} /> {video ? 'Change file' : 'Upload video'}</button>
                <span className="muted small">{video ? video.name : edit.video?.kind === 'file' && !edit.videoUrl ? 'Current upload kept' : ''}</span>
                <input ref={videoRef} type="file" hidden accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setVideo(e.target.files[0] || null)} />
              </div>
            </Field>
            <Field label="Cover picture" optional help="Shown before the video plays. If empty, the linked product's photo is used.">
              <div className="row">
                <button type="button" className="ab" onClick={() => posterRef.current.click()}><Icon name="image" size={14} /> {poster ? 'Change' : 'Upload picture'}</button>
                <span className="muted small">{poster ? poster.name : edit.poster?.url ? 'Current picture kept' : ''}</span>
                <input ref={posterRef} type="file" hidden accept="image/*" onChange={(e) => setPoster(e.target.files[0] || null)} />
              </div>
            </Field>
            <div className="fld">
              <span className="fld-label">Shop the look <em>(optional)</em></span>
              <span className="fld-help">The product worn in the reel. A “Shop” button under the reel opens it.</span>
              <ProductPick value={edit.product} onChange={set('product')} placeholder="Search the product worn in this reel…" />
            </div>
            <Toggle checked={edit.active} onChange={set('active')} label="Show on website" />
          </>
        )}
      </Dialog>
    </div>
  );
}
