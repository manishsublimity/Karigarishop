import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { PageHead, Card, Tabs, SearchBox, useDebounced, Badge, Drawer, Field, Toggle, Pager, Empty, HelpBox, fmtDate, fmtDateTime } from './kit';

const FLOW = ['Pending', 'Processing', 'Shipped', 'Delivered'];
const NEXT = { Pending: 'Processing', Processing: 'Shipped', Shipped: 'Delivered' };
const NEXT_LABEL = { Pending: 'Accept & start packing', Processing: 'Mark as shipped', Shipped: 'Mark as delivered' };
const RETURN_FLOW = ['Requested', 'Approved', 'Picked up', 'Refunded', 'Exchanged', 'Rejected'];
const RETURN_HELP = {
  Requested: 'The customer asked for this. Approve it, or reject with a note.',
  Approved: 'Arrange a pickup. Mark “Picked up” when the parcel is back.',
  'Picked up': 'Check the item, then refund or send the exchange.',
};
const code = (o) => `#${o._id.slice(-6).toUpperCase()}`;

function OrderDrawer({ id, onClose, onChanged }) {
  const [o, setO] = useState(null);
  const [note, setNote] = useState('');
  const [ret, setRet] = useState({ status: '', note: '', restock: true });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    setO(null);
    api.get(`/orders/${id}`).then((r) => { setO(r.data); setNote(r.data.adminNote || ''); setRet({ status: r.data.returnRequest?.status || '', note: r.data.returnRequest?.note || '', restock: !r.data.returnRequest?.restocked }); }).catch((e) => toast.error(errMsg(e)));
  }, [id]);

  const act = async (fn, msg) => {
    setBusy(true);
    try { const { data } = await fn(); setO(data); onChanged(data); toast.success(msg); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const setStatus = (status) => {
    if (status === 'Cancelled' && !window.confirm('Cancel this order? Its items go back into stock.')) return;
    act(() => api.put(`/admin/orders/${o._id}/status`, { status }), `Order marked ${status}`);
  };

  return (
    <Drawer open={Boolean(id)} onClose={onClose} wide title={o ? <>Order {code(o)} <Badge>{o.status}</Badge></> : 'Order'}>
      {!o ? <Loader /> : (
        <>
          {o.status !== 'Cancelled' && o.status !== 'Returned' && (
            <Card title="Progress" icon="truck">
              <div className="row" style={{ gap: 4, marginBottom: 14 }}>
                {FLOW.map((s, i) => {
                  const done = FLOW.indexOf(o.status) >= i;
                  return <div key={s} style={{ flex: 1, display: 'grid', gap: 6 }}><span style={{ height: 6, borderRadius: 9, background: done ? 'var(--a-green)' : 'var(--a-line-2)' }} /><span className="small" style={{ fontWeight: done ? 700 : 500, color: done ? undefined : 'var(--a-muted)' }}>{s}</span></div>;
                })}
              </div>
              <div className="row">
                {NEXT[o.status] && <button className="ab ab-primary" disabled={busy} onClick={() => setStatus(NEXT[o.status])}>{NEXT_LABEL[o.status]} <Icon name="arrowRight" size={14} /></button>}
                {['Pending', 'Processing'].includes(o.status) && <button className="ab ab-danger" disabled={busy} onClick={() => setStatus('Cancelled')}>Cancel order</button>}
                <select className="fi" style={{ width: 'auto', marginLeft: 'auto' }} value={o.status} onChange={(e) => setStatus(e.target.value)} aria-label="Set status">
                  {[...FLOW, 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </Card>
          )}

          {(o.returnRequest?.status || o.status === 'Delivered') && (
            <Card title={o.returnRequest?.status ? `${o.returnRequest.type || 'Return'} request` : 'Return / exchange'} icon="return" actions={o.returnRequest?.status && <Badge>{o.returnRequest.status}</Badge>}>
              {o.returnRequest?.status ? (
                <div className="stack">
                  <dl className="facts">
                    <dt>Reason</dt><dd>{o.returnRequest.reason || '—'}</dd>
                    <dt>Asked on</dt><dd>{fmtDateTime(o.returnRequest.requestedAt)}</dd>
                    {o.returnRequest.restocked && <><dt>Stock</dt><dd>Items added back to stock</dd></>}
                  </dl>
                  {RETURN_HELP[o.returnRequest.status] && <HelpBox>{RETURN_HELP[o.returnRequest.status]}</HelpBox>}
                </div>
              ) : <p className="muted small" style={{ marginBottom: 12 }}>Customers can ask for a return from their account within 7 days of delivery. You can also start one yourself.</p>}
              <div className="fgrid" style={{ marginTop: 10 }}>
                <Field label="Return status">
                  <select className="fi" value={ret.status} onChange={(e) => setRet({ ...ret, status: e.target.value })}>
                    <option value="">— Choose —</option>
                    {RETURN_FLOW.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Note for the customer" optional>
                  <input className="fi" value={ret.note} onChange={(e) => setRet({ ...ret, note: e.target.value })} placeholder="e.g. Pickup on Monday" />
                </Field>
              </div>
              {!o.returnRequest?.restocked && ['Picked up', 'Refunded', 'Exchanged'].includes(ret.status) && (
                <div style={{ marginTop: 10 }}><Toggle checked={ret.restock} onChange={(v) => setRet({ ...ret, restock: v })} label="Put the items back into stock" hint="Turn off if the piece is damaged and can't be sold again" /></div>
              )}
              <button className="ab ab-dark" style={{ marginTop: 12 }} disabled={!ret.status || busy} onClick={() => act(() => api.patch(`/admin/orders/${o._id}/return`, ret), 'Return updated')}>Save return</button>
            </Card>
          )}

          <Card title={`Items (${o.items.length})`} icon="bag" pad={false}>
            {o.items.map((it, i) => (
              <div className="li" key={i}>
                <img className="thumb sq" src={sized(it.image, 100)} alt="" />
                <span className="grow"><strong>{it.name}</strong><span className="muted small">Size {it.size} · {it.qty} × {inr(it.price)}</span></span>
                <strong>{inr(it.qty * it.price)}</strong>
              </div>
            ))}
            <div className="li" style={{ background: 'var(--a-surface-2)' }}>
              <span className="grow muted small">Items {inr(o.itemsPrice)} · Shipping {o.shippingPrice ? inr(o.shippingPrice) : 'Free'} · {o.paymentMethod === 'COD' ? 'Cash on delivery' : o.paymentMethod} · {o.isPaid ? 'Paid' : 'Not paid yet'}</span>
              <strong style={{ fontSize: 16 }}>{inr(o.totalPrice)}</strong>
            </div>
          </Card>

          <div className="grid-2">
            <Card title="Deliver to" icon="pin">
              <p style={{ lineHeight: 1.6 }}>
                <strong>{o.shippingAddress.fullName}</strong><br />
                {o.shippingAddress.address}<br />
                {o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode}
              </p>
              <div className="row" style={{ marginTop: 10 }}>
                <a className="ab ab-sm" href={`tel:+91${o.shippingAddress.phone}`}><Icon name="phone" size={13} /> {o.shippingAddress.phone}</a>
                <a className="ab ab-sm" href={`https://wa.me/91${o.shippingAddress.phone}`} target="_blank" rel="noreferrer">WhatsApp</a>
              </div>
            </Card>
            <Card title="Customer" icon="user">
              <p><strong>{o.user?.name || '—'}</strong></p>
              <p className="muted small">{o.user?.email}</p>
              <p className="muted small" style={{ marginTop: 6 }}>Ordered {fmtDateTime(o.createdAt)}{o.deliveredAt ? ` · delivered ${fmtDate(o.deliveredAt)}` : ''}</p>
              {o.user?._id && <Link className="ab ab-sm" style={{ marginTop: 10 }} to={`/admin/customers?open=${o.user._id}`}>Customer history</Link>}
            </Card>
          </div>

          <Card title="Private note" icon="edit" sub="Only your team sees this.">
            <textarea className="fi" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Courier AWB 1234, customer wants evening delivery" />
            <button className="ab ab-sm" style={{ marginTop: 8 }} disabled={busy || note === (o.adminNote || '')} onClick={() => act(() => api.put(`/admin/orders/${o._id}/status`, { adminNote: note }), 'Note saved')}>Save note</button>
          </Card>
        </>
      )}
    </Drawer>
  );
}

export default function Orders() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || '';
  const openId = params.get('open');
  const page = Number(params.get('page') || 1);
  const [keyword, setKeyword] = useState('');
  const q = useDebounced(keyword);
  const [data, setData] = useState(null);

  const set = (k, v) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k === 'tab') n.delete('page'); return n; }, { replace: k === 'open' });
  const load = () => api.get('/admin/orders', { params: { status: tab, page, q } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { setData(null); load(); }, [tab, page, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const c = data?.counts || {};
  const tabs = [
    { key: '', label: 'All', count: c.all },
    { key: 'open', label: 'To send', count: c.open },
    { key: 'Pending', label: 'New', count: c.Pending },
    { key: 'Processing', label: 'Packing', count: c.Processing },
    { key: 'Shipped', label: 'Shipped', count: c.Shipped },
    { key: 'Delivered', label: 'Delivered', count: c.Delivered },
    { key: 'returns', label: 'Returns & exchanges', count: c.returns },
    { key: 'Cancelled', label: 'Cancelled', count: c.Cancelled },
  ];

  return (
    <div>
      <PageHead
        title={tab === 'returns' ? 'Returns & exchanges' : 'Orders'}
        sub={tab === 'returns' ? 'Every return or exchange a customer asked for. Open one to approve, mark it picked up, refund and put stock back.' : 'Online shop orders. New → Packing → Shipped → Delivered. Open an order to move it along, call the customer or handle a return.'}
      />
      <Tabs value={tab} onChange={(v) => set('tab', v)} tabs={tabs} />
      <div className="toolbar2"><SearchBox value={keyword} onChange={setKeyword} placeholder="Order number, customer name, phone or product…" /></div>
      <Card pad={false}>
        {!data ? <Loader /> : data.orders.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th className="n-r">Total</th><th>Status</th>{tab === 'returns' && <th>Return</th>}<th /></tr></thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o._id} className="clickable" onClick={() => set('open', o._id)}>
                    <td><strong>{code(o)}</strong><div className="muted small">{fmtDateTime(o.createdAt)}</div></td>
                    <td><strong style={{ fontWeight: 600 }}>{o.shippingAddress?.fullName || o.user?.name}</strong><div className="muted small">{o.shippingAddress?.city} · {o.shippingAddress?.phone}</div></td>
                    <td>
                      <div className="row" style={{ gap: 4, flexWrap: 'nowrap' }}>
                        {o.items.slice(0, 3).map((it, i) => <img key={i} className="thumb sq" style={{ width: 34, height: 34 }} src={sized(it.image, 80)} alt="" title={`${it.name} · ${it.size} × ${it.qty}`} />)}
                        <span className="muted small">{o.items.reduce((a, it) => a + it.qty, 0)} pcs</span>
                      </div>
                    </td>
                    <td className="n-r"><strong>{inr(o.totalPrice)}</strong><div className="muted small">{o.isPaid ? 'Paid' : 'COD'}</div></td>
                    <td><Badge>{o.status}</Badge></td>
                    {tab === 'returns' && <td>{o.returnRequest?.status && <><Badge>{o.returnRequest.status}</Badge><div className="muted small">{o.returnRequest.type}</div></>}</td>}
                    <td className="act"><button className="ab ab-sm" onClick={(e) => { e.stopPropagation(); set('open', o._id); }}>Open</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon={tab === 'returns' ? 'return' : 'receipt'} title={tab === 'returns' ? 'No returns' : 'No orders here'} text={q ? 'Try another search.' : undefined} />}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} label="orders" onChange={(n) => set('page', String(n))} />}
      </Card>
      <OrderDrawer id={openId} onClose={() => set('open', '')} onChanged={(o) => setData((d) => d && ({ ...d, orders: d.orders.map((x) => (x._id === o._id ? { ...x, ...o } : x)) }))} />
    </div>
  );
}
