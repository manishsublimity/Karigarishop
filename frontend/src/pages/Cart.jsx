import { Link, useNavigate } from 'react-router-dom';
import { inr } from '../api/client';
import { useCart } from '../context/CartContext';
import Icon from '../components/Icon';
import { ShippingProgress, QtyStepper } from '../components/CartDrawer';
import { EmptyState } from '../components/ui';
import { sized } from '../lib/media';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

export default function Cart() {
  useSeo(PAGE_META['/cart']);
  const { items, updateQty, removeItem, subtotal, shipping, total, count } = useCart();
  const navigate = useNavigate();

  if (!items.length) {
    return (
      <div className="container">
        <EmptyState h="h1" title="Your bag is empty" text="Pieces you add will show up here." action={<Link to="/shop" className="btn btn-primary">Explore the collection</Link>} />
      </div>
    );
  }

  return (
    <div className="container page">
      <h1 className="page-title">Your bag <span className="muted">({count})</span></h1>
      <div className="checkout-grid">
        <div>
          <ShippingProgress />
          <div className="bag-list">
            {items.map((i) => (
              <div key={`${i.product}-${i.size}`} className="bag-item">
                <Link to={`/product/${i.slug}`} className="line-img lg"><img src={sized(i.image, 300)} alt={i.name} /></Link>
                <div className="bag-body">
                  <div className="bag-row">
                    <Link to={`/product/${i.slug}`} className="line-name">{i.name}</Link>
                    <strong>{inr(i.price * i.qty)}</strong>
                  </div>
                  <span className="muted small">Size {i.size} · {inr(i.price)} each</span>
                  <div className="bag-row">
                    <QtyStepper value={i.qty} max={i.maxStock} onChange={(q) => updateQty(i.product, i.size, q)} />
                    <button className="link-btn small" onClick={() => removeItem(i.product, i.size)}><Icon name="trash" size={15} /> Remove</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <Link to="/shop" className="link-arrow mt"><Icon name="arrowLeft" size={16} /> Continue shopping</Link>
        </div>

        <aside className="summary-card">
          <h3>Order summary</h3>
          <div className="sum-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
          <div className="sum-row"><span>Shipping</span><span>{shipping ? inr(shipping) : <span className="ok">Free</span>}</span></div>
          <div className="sum-row total"><span>Total</span><span>{inr(total)}</span></div>
          <button className="btn btn-primary btn-block btn-lg" onClick={() => navigate('/checkout')}>
            Checkout <Icon name="arrowRight" size={18} />
          </button>
          <ul className="trust-list">
            <li><Icon name="shield" size={16} /> Secure checkout</li>
            <li><Icon name="cash" size={16} /> Cash on delivery</li>
            <li><Icon name="scissors" size={16} /> Made-to-measure on request</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
