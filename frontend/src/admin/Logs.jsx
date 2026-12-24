import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { PageHead, Card, Badge, Empty, Pager, useSelection, Check, HelpBox, fmtDateTime, ago, plural } from './kit';

const MODULE_ICON = {
  Products: 'grid', Categories: 'layers', 'Colours & fabrics': 'palette', Inventory: 'box', Orders: 'receipt', Returns: 'return', Customers: 'users', Reviews: 'star', Inbox: 'inbox',
  Bookings: 'calendar', Consultations: 'sparkle', Team: 'team', Roles: 'lock', 'Service areas': 'pin', Pages: 'file', Header: 'layout', Footer: 'list', Testimonials: 'quote', Reels: 'flame', Brand: 'image', SEO: 'globe', Media: 'image', Other: 'info',
};
const ACTION_TONE = { Created: 'green', Updated: 'blue', Deleted: 'red' };

/** Admin → Settings → Activity log: who changed what, filterable by area, deletable. */
export default function Logs() {
  const { user } = useAuth();
  const owner = user?.role === 'admin';
  const [params, setParams] = useSearchParams();
  const module = params.get('module') || '';
  const page = Number(params.get('page') || 1);
  const [data, setData] = useState(null);
  const sel = useSelection(data?.logs);

  const load = () => api.get('/admin/logs', { params: { module, page } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { setData(null); load(); sel.clear(); }, [module, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const del = async (body, confirmText) => {
    if (!window.confirm(confirmText)) return;
    try { const { data: r } = await api.delete('/admin/logs', { data: body }); toast.success(r.message); sel.clear(); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const counts = data?.counts || {};
  const total = Object.values(counts).reduce((a, n) => a + n, 0);
  const modules = Object.keys(MODULE_ICON).filter((m) => counts[m]);

  return (
    <div>
      <PageHead title="Activity log" sub="Every change made in the admin — products, pages, bookings, testimonials, team, header & footer… — with who did it and when."
        actions={owner && total > 0 && <button className="ab ab-danger" onClick={() => del(module ? { module } : { all: true }, module ? `Delete all ${counts[module]} “${module}” entries?` : `Delete the whole activity log (${total} entries)?`)}><Icon name="trash" size={14} /> {module ? `Clear “${module}”` : 'Clear all'}</button>}
      />
      <div className="log-layout">
        <nav className="log-nav" aria-label="Areas">
          <button className={!module ? 'on' : ''} onClick={() => setParams({})}><Icon name="list" size={15} /> Everything <em>{total}</em></button>
          {modules.map((m) => <button key={m} className={module === m ? 'on' : ''} onClick={() => setParams({ module: m })}><Icon name={MODULE_ICON[m]} size={15} /> {m} <em>{counts[m]}</em></button>)}
        </nav>
        <div>
          {owner && sel.count > 0 && (
            <div className="bulkbar"><strong>{plural(sel.count, 'entry', 'entries')} selected</strong>
              <button className="ab ab-danger" onClick={() => del({ ids: sel.list() }, `Delete ${plural(sel.count, 'entry', 'entries')}?`)}><Icon name="trash" size={14} /> Delete</button>
              <button className="ab" style={{ marginLeft: 'auto' }} onClick={sel.clear}>Clear</button>
            </div>
          )}
          <Card pad={false}>
            {!data ? <Loader /> : data.logs.length ? (
              <div className="tw">
                <table className="t">
                  <thead><tr>{owner && <th className="w-chk"><Check checked={sel.all} indeterminate={sel.some} onChange={sel.toggleAll} label="Select all" /></th>}<th>What</th><th>Area</th><th>Who</th><th>When</th></tr></thead>
                  <tbody>
                    {data.logs.map((l) => (
                      <tr key={l._id} className={sel.has(l._id) ? 'sel' : ''}>
                        {owner && <td className="w-chk"><Check checked={sel.has(l._id)} onChange={() => sel.toggle(l._id)} label="Select entry" /></td>}
                        <td><div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}><Badge tone={ACTION_TONE[l.action]}>{l.action}</Badge><span style={{ minWidth: 0 }}>{l.summary}</span></div></td>
                        <td><span className="row" style={{ gap: 6, flexWrap: 'nowrap', whiteSpace: 'nowrap' }}><Icon name={MODULE_ICON[l.module] || 'info'} size={14} /> {l.module}</span></td>
                        <td style={{ whiteSpace: 'nowrap' }}>{l.user?.name}<div className="muted small">{l.user?.role}</div></td>
                        <td style={{ whiteSpace: 'nowrap' }} title={fmtDateTime(l.createdAt)}>{ago(l.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon="clock" title="Nothing logged yet" text="Changes made in the admin from now on appear here." />}
            {data && <Pager page={data.page} pages={data.pages} total={data.total} label="entries" onChange={(n) => setParams(module ? { module, page: n } : { page: n })} />}
          </Card>
          {!owner && <div style={{ marginTop: 12 }}><HelpBox>Only the owner can delete log entries.</HelpBox></div>}
        </div>
      </div>
    </div>
  );
}
