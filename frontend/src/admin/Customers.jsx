import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { PageHead, Card, SearchBox, useDebounced, Badge, Drawer, Tabs, Empty, Stars, Toggle, Stat, fmtDate, fmtShort, ago } from './kit';

function CustomerDrawer({ id, onClose, onChanged }) {
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('orders');
  useEffect(() => {
    if (!id) return;
    setD(null); setTab('orders');
    api.get(`/admin/users/${id}`).then((r) => setD(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [id]);

  const block = async (active) => {
    if (!active && !window.confirm(`Block ${d.user.name}? They won't be able to sign in or order.`)) return;
    try { await api.patch(`/admin/users/${id}`, { active }); setD({ ...d, user: { ...d.user, active } }); onChanged(); toast.success(active ? 'Account unblocked' : 'Account blocked'); } catch (e) { toast.error(errMsg(e)); }
  };

  const returns = d?.orders.filter((o) => o.returnRequest?.status) || [];
  return (
    <Drawer open={Boolean(id)} onClose={onClose} wide title={d ? d.user.name : 'Customer'}>
      {!d ? <Loader /> : (
        <>
          <Card>
            <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
              <span className="adm-avatar" style={{ width: 52, height: 52, fontSize: 20 }}>{d.user.name[0]}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ fontSize: 17 }}>{d.user.name}</strong> {d.user.active === false && <Badge tone="red">Blocked</Badge>}
                <p className="muted small" style={{ marginTop: 4 }}>{d.user.email}{d.user.phone ? ` · ${d.user.phone}` : ''} · customer since {fmtDate(d.user.createdAt)}</p>
                <div className="row" style={{ marginTop: 10 }}>
                  <a className="ab ab-sm" href={`mailto:${d.user.email}`}><Icon name="mail" size={13} /> Email</a>
                  {d.user.phone && <a className="ab ab-sm" href={`tel:+91${d.user.phone}`}><Icon name="phone" size={13} /> Call</a>}
                  {d.user.phone && <a className="ab ab-sm" href={`https://wa.me/91${d.user.phone}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                </div>
              </div>
              <Toggle checked={d.user.active !== false} onChange={block} label={d.user.active !== false ? 'Active' : 'Blocked'} />
            </div>
          </Card>
          <div className="stats" style={{ marginBottom: 0 }}>
            <Stat icon="chart" tone="accent" label="Spent" value={inr(d.stats.spent)} />
            <Stat icon="receipt" tone="blue" label="Orders" value={d.stats.orders} />
            <Stat icon="calendar" tone="violet" label="Bookings" value={d.stats.bookings} />
            <Stat icon="return" tone="amber" label="Returns" value={d.stats.returns} />
          </div>
          <Tabs value={tab} onChange={setTab} tabs={[
            { key: 'orders', label: 'Orders', count: d.orders.length },
            { key: 'bookings', label: 'Tailoring', count: d.bookings.length },
            { key: 'returns', label: 'Returns', count: returns.length },
            { key: 'reviews', label: 'Reviews', count: d.reviews.length },
            { key: 'messages', label: 'Messages', count: d.messages.length },
          ]} />
          <Card pad={false}>
            {tab === 'orders' && (d.orders.length ? d.orders.map((o) => (
              <Link key={o._id} to={`/admin/orders?open=${o._id}`} className="li" style={{ textDecoration: 'none', color: 'inherit' }}>
                <img className="thumb sq" src={sized(o.items[0]?.image, 90)} alt="" />
                <span className="grow"><strong>#{o._id.slice(-6).toUpperCase()} · {o.items.length} item{o.items.length > 1 ? 's' : ''}</strong><span className="muted small">{fmtDate(o.createdAt)}</span></span>
                <strong>{inr(o.totalPrice)}</strong><Badge>{o.status}</Badge>
              </Link>
            )) : <Empty icon="receipt" title="No orders yet" />)}
            {tab === 'bookings' && (d.bookings.length ? d.bookings.map((b) => (
              <Link key={b._id} to={`/admin/bookings?open=${b._id}`} className="li" style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className="stat-ic tone-violet" style={{ display: 'grid', width: 34, height: 34, borderRadius: 9 }}><Icon name="scissors" size={15} /></span>
                <span className="grow"><strong>{b.code} · {b.garment}</strong><span className="muted small">Visit {fmtShort(b.date)}{b.quotedPrice ? ` · quote ${inr(b.quotedPrice)}` : ''}</span></span>
                <Badge>{b.status}</Badge>
              </Link>
            )) : <Empty icon="calendar" title="No tailoring bookings" />)}
            {tab === 'returns' && (returns.length ? returns.map((o) => (
              <Link key={o._id} to={`/admin/orders?open=${o._id}`} className="li" style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className="grow"><strong>#{o._id.slice(-6).toUpperCase()} · {o.returnRequest.type}</strong><span className="muted small">{o.returnRequest.reason}</span></span>
                <Badge>{o.returnRequest.status}</Badge>
              </Link>
            )) : <Empty icon="return" title="No returns" />)}
            {tab === 'reviews' && (d.reviews.length ? d.reviews.map((r) => (
              <div key={r._id} className="li" style={{ alignItems: 'flex-start' }}>
                <img className="thumb sq" src={sized(r.product?.images?.[0]?.url, 90)} alt="" />
                <span className="grow"><strong>{r.product?.name || 'Deleted product'}</strong><Stars value={r.rating} /><span className="muted small" style={{ display: 'block' }}>{r.title} {r.text}</span></span>
                <Badge>{r.status}</Badge>
              </div>
            )) : <Empty icon="star" title="No reviews" />)}
            {tab === 'messages' && (d.messages.length ? d.messages.map((m) => (
              <div key={m._id} className="li" style={{ alignItems: 'flex-start' }}>
                <span className="grow"><strong>{m.topic}</strong><span className="muted small" style={{ display: 'block', whiteSpace: 'pre-wrap' }}>{m.message}</span><span className="muted small">{ago(m.createdAt)}</span></span>
                <Badge tone={m.resolved ? 'green' : 'amber'}>{m.resolved ? 'Done' : 'Open'}</Badge>
              </div>
            )) : <Empty icon="inbox" title="No messages" />)}
          </Card>
        </>
      )}
    </Drawer>
  );
}

export default function Customers() {
  const [params, setParams] = useSearchParams();
  const [keyword, setKeyword] = useState('');
  const q = useDebounced(keyword);
  const [list, setList] = useState(null);
  const openId = params.get('open');
  const load = () => api.get('/admin/users', { params: { q } }).then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <PageHead title="Customers" tag={list?.length} sub="Everyone with an account. Click a customer to see their orders, tailoring bookings, returns, reviews and messages." />
      <div className="toolbar2"><SearchBox value={keyword} onChange={setKeyword} placeholder="Name, email or phone…" /></div>
      <Card pad={false}>
        {!list ? <Loader /> : list.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Customer</th><th className="n-r">Orders</th><th className="n-r">Spent</th><th className="n-r">Bookings</th><th className="n-r">Returns</th><th className="n-r">Reviews</th><th>Last order</th><th>Status</th></tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u._id} className="clickable" onClick={() => setParams({ open: u._id })}>
                    <td><span className="cell-main"><span className="adm-avatar">{u.name[0]}</span><span><strong>{u.name}</strong><span className="muted">{u.email}{u.phone ? ` · ${u.phone}` : ''}</span></span></span></td>
                    <td className="n-r">{u.orderCount}</td>
                    <td className="n-r"><strong>{inr(u.totalSpent)}</strong></td>
                    <td className="n-r">{u.bookingCount}</td>
                    <td className="n-r">{u.returnCount || 0}</td>
                    <td className="n-r">{u.reviewCount}</td>
                    <td className="muted">{u.lastOrderAt ? ago(u.lastOrderAt) : 'Never'}</td>
                    <td>{u.active === false ? <Badge tone="red">Blocked</Badge> : <Badge tone="green">Active</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="users" title="No customers found" />}
      </Card>
      <CustomerDrawer id={openId} onClose={() => setParams({})} onChanged={load} />
    </div>
  );
}
