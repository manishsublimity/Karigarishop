import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { inr } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import Icon from '../components/Icon';
import { EmptyState } from '../components/ui';
import { sized } from '../lib/media';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

export const shortId = (id) => `#${id.slice(-8).toUpperCase()}`;
export const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Account() {
  useSeo(PAGE_META['/account']);
  const { user, isAdmin, logout } = useAuth();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const [orders, setOrders] = useState(null);
  const [bookings, setBookings] = useState(null);

  useEffect(() => {
    api.get('/orders/mine').then((r) => setOrders(r.data)).catch(() => setOrders([]));
    api.get('/bookings/mine').then((r) => setBookings(r.data)).catch(() => setBookings([]));
  }, []);

  const active = orders?.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length ?? 0;

  return (
    <div className="container page account">
      <div className="account-head">
        <div className="avatar">{user.name[0]?.toUpperCase()}</div>
        <div>
          <span className="eyebrow">My account</span>
          <h1>Hello, {user.name.split(' ')[0]}</h1>
          <p className="muted">{user.email}{user.phone ? ` · ${user.phone}` : ''}</p>
        </div>
        <div className="account-actions">
          {(isAdmin || ['tailor', 'designer'].includes(user.role)) && <Link to="/admin" className="btn btn-outline btn-sm">{isAdmin ? 'Admin panel' : 'My work panel'}</Link>}
          <button className="btn btn-ghost btn-sm" onClick={() => { logout(); navigate('/'); }}><Icon name="logout" size={16} /> Log out</button>
        </div>
      </div>

      <div className="stat-row">
        <div className="stat"><strong>{orders?.length ?? '–'}</strong><span>Orders</span></div>
        <div className="stat"><strong>{active}</strong><span>In progress</span></div>
        <Link to="/wishlist" className="stat"><strong>{wishlist.count}</strong><span>Saved pieces</span></Link>
      </div>

      <h2 className="h3">Tailoring bookings</h2>
      {!bookings ? (
        <p className="muted">Loading…</p>
      ) : !bookings.length ? (
        <div className="empty-inline">
          <span className="muted">No tailor bookings yet.</span>
          <Link to="/book" className="btn btn-primary btn-sm">Book a tailor</Link>
        </div>
      ) : (
        <div className="order-cards">
          {bookings.map((b) => (
            <Link to={`/track?code=${b.code}`} key={b.code} className="order-card">
              <div className="order-card-top">
                <span><strong>{b.code}</strong><span className="muted small">{b.quantity} × {b.garment} · visit {fmt(b.date)}</span></span>
                <span className={`status ${b.status === 'Delivered' ? 'status-delivered' : b.status === 'Cancelled' ? 'status-cancelled' : 'status-processing'}`}>{b.status}</span>
              </div>
              <div className="track-bar sm"><span style={{ width: `${b.progress}%` }} /></div>
            </Link>
          ))}
        </div>
      )}

      <h2 className="h3">Order history</h2>
      {!orders ? (
        <p className="muted">Loading…</p>
      ) : !orders.length ? (
        <EmptyState icon="receipt" title="No orders yet" text="When you place an order, you can track it here." action={<Link to="/shop" className="btn btn-primary">Start shopping</Link>} />
      ) : (
        <div className="order-cards">
          {orders.map((o) => (
            <Link to={`/orders/${o._id}`} key={o._id} className="order-card">
              <div className="order-card-top">
                <span><strong>{shortId(o._id)}</strong><span className="muted small">Placed {fmt(o.createdAt)}</span></span>
                <span className={`status status-${o.status.toLowerCase()}`}>{o.status}</span>
              </div>
              <div className="order-card-body">
                <div className="thumbs">
                  {o.items.slice(0, 4).map((i) => <img key={i.product + i.size} src={sized(i.image, 120)} alt="" />)}
                  {o.items.length > 4 && <span className="more">+{o.items.length - 4}</span>}
                </div>
                <span className="order-total"><span className="muted small">{o.items.reduce((s, i) => s + i.qty, 0)} items</span><strong>{inr(o.totalPrice)}</strong></span>
                <Icon name="chevronRight" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
