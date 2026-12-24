import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { videoPoster } from '../components/service';
import { PageHead, Card, Tabs, Badge, Stars, Toggle, Dialog, Field, Seg, Empty, HelpBox, useSelection, Check, plural, ago } from './kit';

const EMPTY = { name: '', location: '', rating: 5, text: '', type: 'text', videoUrl: '', active: true, order: 0 };

/** Upload helper inside the dialog — picks a file and shows its name or the current one. */
/** An upload card: big target, preview of what's chosen (new file or the current one), remove. */
function UploadCard({ accept, file, onFile, currentUrl, icon, title, hint, video, children }) {
  const ref = useRef();
  const [preview, setPreview] = useState(null);
  useEffect(() => {
    if (!file) { setPreview(null); return undefined; }
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const src = preview || currentUrl;
  return (
    <div className="up-card">
      <div className="up-head"><span className="up-ic"><Icon name={icon} size={16} /></span><span><strong>{title}</strong><em>{hint}</em></span></div>
      <button type="button" className={`up-drop ${src ? 'has' : ''}`} onClick={() => ref.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0]); }}>
        {src ? (video ? <video src={src} muted /> : <img src={src} alt="" />) : <span><Icon name="upload" size={20} /><b>Click or drop a file</b></span>}
      </button>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="muted small" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file ? file.name : currentUrl ? 'Current file' : 'Nothing chosen'}</span>
        {file && <button type="button" className="ab ab-sm ab-ghost ab-danger" onClick={() => onFile(null)}>Remove</button>}
      </div>
      {children}
      <input ref={ref} type="file" hidden accept={accept} onChange={(e) => { onFile(e.target.files[0] || null); e.target.value = ''; }} />
    </div>
  );
}

export default function Testimonials() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('all');
  const [edit, setEdit] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [video, setVideo] = useState(null);
  const [progress, setProgress] = useState(null);

  const load = () => api.get('/admin/testimonials').then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, []);

  const open = (t) => { setPhoto(null); setVideo(null); setEdit(t ? { ...EMPTY, ...t, videoUrl: t.video?.kind === 'youtube' ? t.video.url : '' } : { ...EMPTY }); };

  const save = async () => {
    const fd = new FormData();
    ['name', 'location', 'rating', 'text', 'type', 'active', 'order'].forEach((k) => fd.append(k, String(edit[k] ?? '')));
    if (edit.type === 'video' && edit.videoUrl && !video) fd.append('videoUrl', edit.videoUrl);
    if (photo) fd.append('photo', photo);
    if (video) fd.append('video', video);
    setProgress(0);
    try {
      const cfg = { onUploadProgress: (ev) => ev.total && setProgress(Math.round((ev.loaded / ev.total) * 100)) };
      if (edit._id) await api.put(`/admin/testimonials/${edit._id}`, fd, cfg); else await api.post('/admin/testimonials', fd, cfg);
      toast.success('Saved'); setEdit(null); load();
    } catch (err) { toast.error(errMsg(err)); } finally { setProgress(null); }
  };
  const patch = async (t, fields) => {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v)));
    try { await api.put(`/admin/testimonials/${t._id}`, fd); } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (t) => {
    if (!window.confirm(`Delete the testimonial from ${t.name}?`)) return;
    try { await api.delete(`/admin/testimonials/${t._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const bulkDelete = async () => {
    if (!window.confirm(`Delete ${plural(sel.count, 'testimonial')}? This can't be undone.`)) return;
    try { const { data } = await api.post('/admin/testimonials/bulk-delete', { ids: sel.list() }); toast.success(data.message); sel.clear(); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const shown = (list || []).filter((t) => tab === 'all' || (tab === 'video' ? t.type === 'video' : tab === 'text' ? t.type === 'text' : !t.active));
  const set = (k) => (e) => setEdit((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const sel = useSelection(shown);

  return (
    <div>
      <PageHead
        title="Testimonials"
        sub="Customer reviews and video blessings shown on the home page and the Testimonials page. The newest added or edited show first — tick boxes to delete one or many."
        actions={<button className="ab ab-primary" onClick={() => open(null)}><Icon name="plus" size={15} /> Add testimonial</button>}
      />
      {list?.some((t) => t.isSample) && <HelpBox tone="amber">Entries marked <strong>Demo</strong> are examples — they never show on the live site. Delete them once you add real ones.</HelpBox>}
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'all', label: 'All', count: list?.length },
        { key: 'text', label: 'Written', count: list?.filter((t) => t.type === 'text').length },
        { key: 'video', label: 'Video', count: list?.filter((t) => t.type === 'video').length },
        { key: 'hidden', label: 'Hidden', count: list?.filter((t) => !t.active).length },
      ]} />
      {sel.count > 0 && (
        <div className="bulkbar"><strong>{plural(sel.count, 'testimonial')} selected</strong>
          <button className="ab ab-danger" onClick={bulkDelete}><Icon name="trash" size={14} /> Delete</button>
          <button className="ab" style={{ marginLeft: 'auto' }} onClick={sel.clear}>Clear</button>
        </div>
      )}
      <Card pad={false}>
        {!list ? <Loader /> : shown.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th className="w-chk"><Check checked={sel.all} indeterminate={sel.some} onChange={sel.toggleAll} label="Select all" /></th><th>Customer</th><th>Type</th><th>Rating</th><th>Review</th><th>Updated</th><th>On site</th><th /></tr></thead>
              <tbody>
                {shown.map((t) => {
                  return (
                    <tr key={t._id} className={`${t.active ? '' : 'off'} ${sel.has(t._id) ? 'sel' : ''}`}>
                      <td className="w-chk"><Check checked={sel.has(t._id)} onChange={() => sel.toggle(t._id)} label={`Select ${t.name}`} /></td>
                      <td>
                        <span className="cell-main" style={{ minWidth: 180 }}>
                          {t.type === 'video' && videoPoster(t) ? <img className="thumb sq" src={videoPoster(t)} alt="" /> : t.photo?.url ? <img className="thumb round" src={t.photo.url} alt="" /> : <span className="adm-avatar">{t.name[0]}</span>}
                          <span><strong>{t.name}</strong><span className="muted">{t.location || '—'}</span></span>
                        </span>
                      </td>
                      <td><Badge tone={t.type === 'video' ? 'violet' : 'blue'} plain>{t.type === 'video' ? 'Video' : 'Written'}</Badge>{t.isSample && <div style={{ marginTop: 4 }}><Badge tone="amber" plain>Demo</Badge></div>}</td>
                      <td><Stars value={t.rating} /></td>
                      <td style={{ maxWidth: 360 }}><span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{t.text || <span className="muted">—</span>}</span></td>
                      <td className="muted" style={{ whiteSpace: 'nowrap' }}>{ago(t.updatedAt)}</td>
                      <td><Toggle checked={t.active} onChange={(v) => { setList((l) => l.map((x) => (x._id === t._id ? { ...x, active: v } : x))); patch(t, { active: v }); }} /></td>
                      <td className="act">
                        <button className="ab ab-sm" onClick={() => open(t)}><Icon name="edit" size={13} /> Edit</button>
                        <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(t)} aria-label="Delete"><Icon name="trash" size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="quote" title="No testimonials yet" action={<button className="ab ab-primary" onClick={() => open(null)}>Add the first one</button>} />}
      </Card>

      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} wide title={edit?._id ? `Edit — ${edit.name}` : 'Add a testimonial'} onSubmit={save}
        footer={<><button type="button" className="ab" onClick={() => setEdit(null)}>Cancel</button><button className="ab ab-primary" disabled={progress !== null}>{progress !== null ? `Uploading ${progress}%` : 'Save'}</button></>}>
        {edit && (
          <>
            <Seg value={edit.type} onChange={set('type')} options={[{ value: 'text', label: 'Written review' }, { value: 'video', label: 'Video testimonial' }]} />
            <div className="fgrid">
              <Field label="Customer name"><input className="fi" value={edit.name} onChange={set('name')} required /></Field>
              <Field label="Area" optional><input className="fi" value={edit.location} onChange={set('location')} placeholder="Malviya Nagar, Jaipur" /></Field>
              <Field label="Rating">
                <select className="fi" value={edit.rating} onChange={set('rating')}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}  ({n})</option>)}</select>
              </Field>
              <Field label="Show on website"><div style={{ paddingTop: 8 }}><Toggle checked={edit.active} onChange={set('active')} label={edit.active ? 'Visible' : 'Hidden'} /></div></Field>
              <Field label={edit.type === 'text' ? 'What they said' : 'Caption'} optional={edit.type === 'video'} className="span-2">
                <textarea className="fi" rows={4} value={edit.text} onChange={set('text')} required={edit.type === 'text'} />
              </Field>
            </div>
            <div className={`up-grid ${edit.type === 'video' ? '' : 'one'}`}>
              {edit.type === 'video' && (
                <UploadCard accept="video/mp4,video/webm,video/quicktime" file={video} onFile={setVideo} currentUrl={edit.video?.kind === 'file' ? edit.video.url : ''} icon="video" title="Video" hint="MP4, WEBM or MOV · up to 60MB" video>
                  <div className="or-line"><span>or paste a YouTube link</span></div>
                  <input className="fi" value={edit.videoUrl} onChange={set('videoUrl')} placeholder="https://youtu.be/…" disabled={Boolean(video)} />
                </UploadCard>
              )}
              <UploadCard accept="image/*" file={photo} onFile={setPhoto} currentUrl={edit.photo?.url} icon="image" title={edit.type === 'video' ? 'Cover photo' : 'Customer photo'} hint={edit.type === 'video' ? 'Shown before the video plays (optional)' : 'A small round photo (optional)'} />
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
