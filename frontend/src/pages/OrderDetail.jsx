import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Icon from '../components/Icon';
import Loader from '../components/Loader';
import { EmptyState, Modal } from '../components/ui';
import { sized } from '../lib/media';
import { shortId, fmt } from './Account';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

const STEPS = [
  { key: 'Pending', label: 'Order placed', icon: 'receipt' },
  { key: 'Processing', label: 'Being crafted', icon: 'scissors' },
  { key: 'Shipped', label: 'Shipped', icon: 'truck' },
  { key: 'Delivered', label: 'Delivered', icon: 'check' },
];

export default function OrderDetail() {
  useSeo(PAGE_META['/account']);
  const { id } = useParams();
  const { state } = useLocation();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [ret, setRet] = useState(null); // { type, reason } while the return form is open
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch((e) => setError(errMsg(e)));
  }, [id]);

  const cancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      const { data } = await api.put(`/orders/${id}/cancel`);
      setOrder({ ...order, ...data });
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const askReturn = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put(`/orders/${id}/return`, ret);
      setOrder({ ...order, ...data });
      setRet(null);
      toast.success('Request sent — we will call you to arrange the pickup');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };
  const delivered = order?.status === 'Delivered';
  const withinWindow = delivered && Date.now() - new Date(order.deliveredAt || order.updatedAt).getTime() < 7 * 864e5;

  if (error) return <div className="container"><EmptyState icon="receipt" title="Order not found" text={error} action={<Link to="/account" className="btn btn-primary">My orders</Link>} /></div>;
  if (!order) return <Loader />;

  const a = order.shippingAddress;
  const stepIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div className="container page">
      {state?.placed && (
        <div className="success-hero">
          <div className="success-icon"><Icon name="check" size={32} stroke={2.5} /></div>
          <h1>Thank you — your order is placed!</h1>
          <p className="muted">Order {shortId(order._id)} · Updates will be shared on {a.phone}.</p>
          <div className="row gap center-row">
            <Link to="/shop" className="btn btn-primary">Continue shopping</Link>
            <Link to="/bespoke" className="btn btn-outline">Explore bespoke</Link>
          </div>
        </div>
      )}

      {!state?.placed && <Link to="/account" className="link-arrow"><Icon name="arrowLeft" size={16} /> My orders</Link>}

      <div className="order-head">
        <div>
          <h2>Order {shortId(order._id)}</h2>
          <p className="muted">Placed on {fmt(order.createdAt)}</p>
        </div>
        <span className={`status status-${order.status.toLowerCase()}`}>{order.status}</span>
      </div>

      {order.status === 'Cancelled' ? (
        <div className="notice notice-danger"><Icon name="alert" size={18} /> This order was cancelled. Any items have been returned to stock.</div>
      ) : (
        <ol className="track">
          {STEPS.map((s, i) => (
            <li key={s.key} className={i <= stepIdx ? 'done' : ''}>
              <span className="track-dot"><Icon name={s.icon} size={16} /></span>
              <span>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="checkout-grid">
        <div className="form-card">
          <h3>Items</h3>
          {order.items.map((i) => (
            <div key={i.product + i.size} className="summary-item lg">
              <span className="thumb"><img src={sized(i.image, 200)} alt="" /></span>
              <span className="grow"><strong>{i.name}</strong><span className="muted small">Size {i.size} · Qty {i.qty}</span></span>
              <span>{inr(i.price * i.qty)}</span>
            </div>
          ))}
        </div>
        <aside className="summary-card">
          <h3>Delivery</h3>
          <p className="address">
            <strong>{a.fullName}</strong><br />
            {a.address}<br />
            {a.city}, {a.state} – {a.pincode}<br />
            <Icon name="phone" size={14} /> {a.phone}
          </p>
          <div className="sum-row"><span>Subtotal</span><span>{inr(order.itemsPrice)}</span></div>
          <div className="sum-row"><span>Shipping</span><span>{order.shippingPrice ? inr(order.shippingPrice) : <span className="ok">Free</span>}</span></div>
          <div className="sum-row total"><span>Total</span><span>{inr(order.totalPrice)}</span></div>
          <p className="muted small">Cash on delivery · {order.isPaid ? 'Paid' : 'Payment due on delivery'}</p>
          {order.status === 'Pending' && <button className="btn btn-outline btn-block" onClick={cancel}>Cancel order</button>}
          {order.returnRequest?.status ? (
            <div className="notice"><Icon name="return" size={18} /> <span><strong>{order.returnRequest.type} request: {order.returnRequest.status}</strong>{order.returnRequest.note && <><br />{order.returnRequest.note}</>}</span></div>
          ) : withinWindow && (
            <button className="btn btn-outline btn-block" onClick={() => setRet({ type: 'Exchange', reason: '' })}><Icon name="return" size={16} /> Return / exchange</button>
          )}
          {delivered && !withinWindow && !order.returnRequest?.status && <p className="muted small">The 7-day return window has closed. Need help? <Link to="/contact">Contact us</Link>.</p>}
          <Modal open={Boolean(ret)} onClose={() => setRet(null)} title="Return or exchange">
            {ret && (
              <form className="stack" onSubmit={askReturn}>
                <div className="seg seg-block">
                  {['Exchange', 'Return'].map((t) => <button type="button" key={t} className={ret.type === t ? 'active' : ''} onClick={() => setRet({ ...ret, type: t })}>{t === 'Exchange' ? 'Exchange (other size)' : 'Return for refund'}</button>)}
                </div>
                <label className="field">What went wrong?<textarea rows={4} required minLength={5} maxLength={500} value={ret.reason} onChange={(e) => setRet({ ...ret, reason: e.target.value })} placeholder="e.g. Size M is tight at the chest — I'd like L" /></label>
                <p className="muted small">Items must be unused with tags. Custom-size pieces can't be returned. See our <Link to="/return-policy">returns policy</Link>.</p>
                <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send request'}</button>
              </form>
            )}
          </Modal>
        </aside>
      </div>
    </div>
  );
}
