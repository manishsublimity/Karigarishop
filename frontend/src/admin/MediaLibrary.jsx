import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, Tabs, SearchBox, Empty, Drawer, Badge, useSelection, Check, uploadFile, plural, fmtDateTime } from './kit';

const size = (b) => (!b ? '—' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

/** Website → Media library: every photo & video on the site, where it's used, upload and delete. */
export default function MediaLibrary() {
  const [list, setList] = useState(null);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(null);
  const input = useRef();

  const load = () => api.get('/admin/media/library').then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, []);

  const shown = (list || []).filter((m) => {
    if (tab === 'images' && m.kind !== 'image') return false;
    if (tab === 'videos' && m.kind !== 'video') return false;
    if (tab === 'unused' && m.usedIn.length) return false;
    if (tab === 'uploaded' && m.source !== 'uploaded') return false;
    if (tab === 'linked' && m.source !== 'linked') return false;
    return !q || `${m.url} ${m.usedIn.join(' ')}`.toLowerCase().includes(q.toLowerCase());
  }).map((m) => ({ ...m, _id: m.url }));
  const sel = useSelection(shown.filter((m) => m.deletable));

  const upload = async (files) => {
    const arr = Array.from(files);
    for (const [i, f] of arr.entries()) {
      setBusy(`Uploading ${i + 1} of ${arr.length}…`);
      // eslint-disable-next-line no-await-in-loop
      try { await uploadFile(f); } catch (e) { toast.error(`${f.name}: ${errMsg(e)}`); }
    }
    setBusy(null);
    toast.success(`${plural(arr.length, 'file')} uploaded`);
    load();
  };

  const remove = async (items) => {
    const used = items.filter((m) => m.usedIn.length).length;
    if (!window.confirm(used ? `${used} of these ${items.length} files are used on the website and will show as broken there. Delete anyway?` : `Delete ${plural(items.length, 'file')} for good?`)) return;
    try {
      const { data } = await api.post('/admin/media/delete', { items: items.map((m) => ({ url: m.url, public_id: m.public_id })), force: used > 0 });
      toast.success(data.message); sel.clear(); setOpen(null); load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const c = (fn) => (list || []).filter(fn).length;
  return (
    <div>
      <PageHead
        title="Media library"
        sub="Every photo and video on your website in one place — where each one is used, plus files nothing uses any more."
        actions={<>
          <button className="ab ab-primary" onClick={() => input.current.click()} disabled={Boolean(busy)}><Icon name="upload" size={15} /> {busy || 'Upload files'}</button>
          <input ref={input} type="file" multiple hidden accept="image/*,video/mp4,video/webm,video/quicktime" onChange={(e) => { if (e.target.files.length) upload(e.target.files); e.target.value = ''; }} />
        </>}
      />
      {list && (
        <div className="mini-stats">
          <span><Icon name="image" size={14} /> <b>{c((m) => m.kind === 'image')}</b> photos</span>
          <span><Icon name="video" size={14} /> <b>{c((m) => m.kind === 'video')}</b> videos</span>
          <span><Icon name="upload" size={14} /> <b>{c((m) => m.source === 'uploaded')}</b> uploaded · {size((list || []).reduce((a, m) => a + (m.size || 0), 0))}</span>
          <span className="warn"><Icon name="alert" size={14} /> <b>{c((m) => !m.usedIn.length)}</b> not used anywhere</span>
        </div>
      )}
      <Tabs value={tab} onChange={(v) => { setTab(v); sel.clear(); }} tabs={[
        { key: 'all', label: 'All', count: list?.length },
        { key: 'images', label: 'Photos', count: list && c((m) => m.kind === 'image') },
        { key: 'videos', label: 'Videos', count: list && c((m) => m.kind === 'video') },
        { key: 'uploaded', label: 'Uploaded', count: list && c((m) => m.source === 'uploaded') },
        { key: 'linked', label: 'Linked', count: list && c((m) => m.source === 'linked') },
        { key: 'unused', label: 'Not used', count: list && c((m) => !m.usedIn.length) },
      ]} />
      <div className="toolbar2">
        <SearchBox value={q} onChange={setQ} placeholder="Search by product, page or file name…" />
        {shown.some((m) => m.deletable) && <label className="row" style={{ gap: 6, cursor: 'pointer' }}><Check checked={sel.all} indeterminate={sel.some} onChange={sel.toggleAll} label="Select all" /> Select all</label>}
      </div>
      {sel.count > 0 && (
        <div className="bulkbar"><strong>{plural(sel.count, 'file')} selected</strong>
          <button className="ab ab-danger" onClick={() => remove(shown.filter((m) => sel.has(m._id)))}><Icon name="trash" size={14} /> Delete</button>
          <button className="ab" style={{ marginLeft: 'auto' }} onClick={sel.clear}>Clear</button>
        </div>
      )}
      <Card pad={false}>
        {!list ? <Loader /> : shown.length ? (
          <div className="media-grid">
            {shown.map((m) => (
              <div key={m.url} className={`media-tile ${sel.has(m._id) ? 'sel' : ''}`}>
                <button type="button" className="media-thumb" onClick={() => setOpen(m)} aria-label="Open details">
                  {m.kind === 'video' ? <video src={m.url} muted preload="metadata" /> : <img src={m.url} alt="" loading="lazy" />}
                  {m.kind === 'video' && <span className="media-kind"><Icon name="play" size={12} fill="currentColor" /></span>}
                </button>
                {m.deletable && <span className="media-chk"><Check checked={sel.has(m._id)} onChange={() => sel.toggle(m._id)} label="Select file" /></span>}
                <div className="media-meta">
                  {m.usedIn.length ? <span className="small" title={m.usedIn.join('\n')}>{m.usedIn[0]}{m.usedIn.length > 1 ? ` +${m.usedIn.length - 1}` : ''}</span> : <Badge tone="amber" plain>Not used</Badge>}
                  <span className="muted small">{m.source === 'linked' ? 'Linked' : size(m.size)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : <Empty icon="image" title="Nothing here" />}
      </Card>

      <Drawer open={Boolean(open)} onClose={() => setOpen(null)} title="File details" footer={open?.deletable && <button className="ab ab-danger" onClick={() => remove([open])}><Icon name="trash" size={14} /> Delete file</button>}>
        {open && (
          <>
            <a className="md-preview" href={open.url} target="_blank" rel="noreferrer" title="Open full size">
              {open.kind === 'video' ? <video src={open.url} controls /> : <img src={open.url} alt="" />}
            </a>
            <p className="md-meta">
              {open.kind === 'video' ? 'Video' : 'Photo'}{open.size ? ` · ${size(open.size)}` : ''}{open.at ? ` · added ${fmtDateTime(open.at)}` : ''}{open.source === 'linked' ? ' · linked from another site' : ''}
            </p>
            <div className="md-link">
              <input className="fi" readOnly value={open.url} onFocus={(e) => e.target.select()} aria-label="File address" />
              <button className="ab ab-sm" onClick={() => { navigator.clipboard?.writeText(new URL(open.url, window.location.origin).href); toast.success('Link copied'); }}><Icon name="copy" size={13} /> Copy</button>
            </div>
            <div className="md-used">
              <span className="md-used-h">{open.usedIn.length ? `Used in ${open.usedIn.length} place${open.usedIn.length > 1 ? 's' : ''}` : 'Not used anywhere — safe to delete'}</span>
              {open.usedIn.map((u) => <span key={u} className="md-used-i"><Icon name="link" size={12} /> {u}</span>)}
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}
