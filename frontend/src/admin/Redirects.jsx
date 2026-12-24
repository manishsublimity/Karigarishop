import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, Empty, Toggle, Badge, ago } from './kit';
import { LinkPicker } from './editorFields';

/** SEO → Redirects: send old addresses to new ones so visitors and Google never hit a dead page. */
export default function Redirects() {
  const [list, setList] = useState(null);
  const [form, setForm] = useState({ from: '', to: '', type: 301 });
  const load = () => api.get('/admin/redirects').then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!form.from.trim() || !form.to.trim()) return toast.error('Fill in both addresses');
    try { await api.post('/admin/redirects', form); toast.success('Redirect added'); setForm({ from: '', to: '', type: 301 }); load(); } catch (err) { toast.error(errMsg(err)); }
    return undefined;
  };
  const patch = async (r, body) => { try { await api.put(`/admin/redirects/${r._id}`, body); load(); } catch (e) { toast.error(errMsg(e)); } };
  const remove = async (r) => { if (!window.confirm(`Delete the redirect from ${r.from}?`)) return; try { await api.delete(`/admin/redirects/${r._id}`); toast.success('Redirect deleted'); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div>
      <PageHead title="Redirects" sub="Renamed or removed a page or product? Send its old address to the new one, so visitors and Google never land on a missing page." />
      <Card>
        <form className="redir-form" onSubmit={add}>
          <label className="fld"><span>Old address</span><input className="fi" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} placeholder="/product/old-name" /></label>
          <Icon name="arrowRight" size={18} className="redir-arrow" />
          <div className="fld"><span className="fld-label">Goes to</span><LinkPicker value={form.to} onChange={(to) => setForm({ ...form, to })} /></div>
          <label className="fld"><span>Type</span>
            <select className="fi" value={form.type} onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}>
              <option value={301}>Permanent (301)</option>
              <option value={302}>Temporary (302)</option>
            </select>
          </label>
          <button className="ab ab-primary"><Icon name="plus" size={14} /> Add</button>
        </form>
        <p className="fld-help" style={{ marginTop: 8 }}>Use <strong>Permanent</strong> when the old page is gone for good — Google moves its ranking to the new address. Use <strong>Temporary</strong> for short-term changes (a sale page, a page under repair).</p>
      </Card>
      <div style={{ height: 14 }} />
      <Card pad={false}>
        {!list ? <Loader /> : list.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Old address</th><th>Goes to</th><th>Type</th><th className="n-r">Used</th><th>On</th><th /></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r._id} className={r.active ? '' : 'off'}>
                    <td><code>{r.from}</code><div className="muted small">added {ago(r.createdAt)}</div></td>
                    <td style={{ minWidth: 220 }}><LinkPicker value={r.to} onChange={(to) => patch(r, { to })} /></td>
                    <td><Badge tone={r.type === 301 ? 'blue' : 'amber'} plain>{r.type === 301 ? 'Permanent' : 'Temporary'}</Badge></td>
                    <td className="n-r">{r.hits}</td>
                    <td><Toggle checked={r.active} onChange={(v) => patch(r, { active: v })} /></td>
                    <td className="act"><button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(r)} aria-label="Delete redirect"><Icon name="trash" size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="return" title="No redirects yet" text="Add one above when you rename or remove a page." />}
      </Card>
    </div>
  );
}
