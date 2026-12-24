import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { BookingDrawer, STAGES, progressOf, isOverdue } from './bookingShared';
import { PageHead, Card, Tabs, SearchBox, useDebounced, Badge, Stat, Pager, Empty, HelpBox, fmtShort } from './kit';

export default function Bookings() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'open';
  const assigned = params.get('assignedTo') || '';
  const open = params.get('open');
  const page = Number(params.get('page') || 1);
  const [keyword, setKeyword] = useState('');
  const q = useDebounced(keyword);
  const [data, setData] = useState(null);
  const [team, setTeam] = useState([]);

  const set = (patch) => setParams((p) => { const n = new URLSearchParams(p); Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k))); return n; });
  const load = useCallback(() => {
    const p = { page, q: q || undefined, status: status || undefined };
    if (assigned) p.assignedTo = assigned;
    return api.get('/admin/bookings', { params: p }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [status, assigned, page, q]);

  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => { api.get('/admin/team').then((r) => setTeam(r.data)).catch(() => {}); }, []);

  const c = data?.counts || {};
  const openCount = Object.entries(c).filter(([k]) => !['Delivered', 'Cancelled'].includes(k)).reduce((a, [, n]) => a + n, 0);
  const tabKey = assigned === 'none' ? 'unassigned' : status;

  return (
    <div>
      <PageHead title="Tailoring bookings" sub="Home-visit requests from “Book a tailor”. Open a booking to confirm the visit, put a team on it (tailor, designer, measurement, delivery) and move it stage by stage to delivery." />
      <div className="stats">
        <Stat icon="calendar" tone="accent" label="New — call to confirm" value={c.New || 0} alert={c.New > 0} />
        <Stat icon="scissors" tone="violet" label="Jobs in progress" value={openCount} />
        <Stat icon="truck" tone="amber" label="Out for delivery" value={c['Out for delivery'] || 0} />
        <Stat icon="check" tone="green" label="Delivered" value={c.Delivered || 0} />
      </div>
      <Tabs value={tabKey} onChange={(k) => (k === 'unassigned' ? set({ status: 'open', assignedTo: 'none', page: '' }) : set({ status: k || '', assignedTo: '', page: '' }))} tabs={[
        { key: 'open', label: 'In progress', count: openCount },
        { key: 'New', label: 'New', count: c.New || 0 },
        { key: 'unassigned', label: 'No tailor yet' },
        { key: 'In stitching', label: 'Stitching', count: c['In stitching'] || 0 },
        { key: 'Out for delivery', label: 'Out for delivery', count: c['Out for delivery'] || 0 },
        { key: 'Delivered', label: 'Delivered', count: c.Delivered || 0 },
        { key: 'Cancelled', label: 'Cancelled', count: c.Cancelled || 0 },
      ]} />
      <div className="toolbar2"><SearchBox value={keyword} onChange={setKeyword} placeholder="Booking ID, name, phone or area…" /></div>
      <Card pad={false}>
        {!data ? <Loader /> : data.bookings.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Booking</th><th>Customer</th><th>Home visit</th><th>Team</th><th>Ready by</th><th>Progress</th><th>Stage</th></tr></thead>
              <tbody>
                {data.bookings.map((b) => (
                  <tr key={b._id} className="clickable" onClick={() => set({ open: b._id })}>
                    <td><strong>{b.code}</strong><div className="muted small">{b.quantity} × {b.garment} · {b.forWhom}</div></td>
                    <td><strong style={{ fontWeight: 600 }}>{b.name}</strong><div className="muted small">{b.phone} · {b.area}</div></td>
                    <td>{fmtShort(b.date)}<div className="muted small">{b.timeSlot}</div></td>
                    <td>
                      {b.assignedTo ? <div className="small"><Icon name="scissors" size={12} /> {b.assignedTo.name}</div> : <Badge tone="amber">No tailor</Badge>}
                      {b.crew?.designer && <div className="muted small"><Icon name="sparkle" size={12} /> {b.crew.designer.name}</div>}
                      {b.crew?.measurer && <div className="muted small"><Icon name="measure" size={12} /> {b.crew.measurer.name}</div>}
                      {b.crew?.delivery && <div className="muted small"><Icon name="truck" size={12} /> {b.crew.delivery.name}</div>}
                    </td>
                    <td style={{ color: isOverdue(b) ? 'var(--a-red)' : undefined, fontWeight: isOverdue(b) ? 700 : 400 }}>{fmtShort(b.estimatedCompletion)}{isOverdue(b) && <div className="small">Overdue</div>}</td>
                    <td style={{ minWidth: 110 }}><div className="bar-row" style={{ gridTemplateColumns: '1fr 34px' }}><span className="bar-track"><span style={{ width: `${progressOf(b.status)}%`, background: b.status === 'Delivered' ? '#13795b' : '#b4532a' }} /></span><b className="small">{progressOf(b.status)}%</b></div></td>
                    <td><Badge>{b.status}</Badge>{b.priority === 'Urgent' && <div style={{ marginTop: 4 }}><Badge tone="red">Urgent</Badge></div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="calendar" title="No bookings here" />}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} label="bookings" onChange={(n) => set({ page: String(n) })} />}
      </Card>
      <div style={{ marginTop: 14 }}><HelpBox>Stages: {STAGES.join(' → ')}</HelpBox></div>
      <BookingDrawer id={open} team={team} onClose={() => set({ open: '' })} onSaved={() => load()} />
    </div>
  );
}
