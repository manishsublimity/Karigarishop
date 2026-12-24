import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { inr } from '../api/client';
import { useCart, FREE_SHIPPING_ABOVE } from '../context/CartContext';
import { sized } from '../lib/media';
import Icon from './Icon';

export function ShippingProgress() {
  const { subtotal, toFreeShipping } = useCart();
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_ABOVE) * 100);
  return (
    <div className="ship-progress">
      <p>
        {toFreeShipping > 0 ? (
          <>You're <strong>{inr(toFreeShipping)}</strong> away from <strong>free shipping</strong></>
        ) : (
          <><Icon name="check" size={16} /> You've unlocked <strong>free shipping</strong></>
        )}
      </p>
      <div className="bar"><span style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function QtyStepper({ value, onChange, max }) {
  return (
    <div className="stepper">
      <button type="button" aria-label="Decrease" onClick={() => onChange(value - 1)} disabled={value <= 1}><Icon name="minus" size={14} /></button>
      <span>{value}</span>
      <button type="button" aria-label="Increase" onClick={() => onChange(value + 1)} disabled={value >= max}><Icon name="plus" size={14} /></button>
    </div>
  );
}

export default function CartDrawer() {
  const { items, drawerOpen, closeDrawer, updateQty, removeItem, subtotal, count } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!drawerOpen) return undefined;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && closeDrawer();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen, closeDrawer]);

  const go = (to) => {
    closeDrawer();
    navigate(to);
  };

  return (
    <>
      <div className={`sheet-backdrop ${drawerOpen ? 'show' : ''}`} onClick={closeDrawer} />
      <aside className={`side-sheet right cart-drawer ${drawerOpen ? 'open' : ''}`} aria-hidden={!drawerOpen} aria-label="Shopping bag">
        <div className="sheet-head">
          <h3>Your bag <span className="muted">({count})</span></h3>
          <button className="icon-btn" aria-label="Close bag" onClick={closeDrawer}><Icon name="close" /></button>
        </div>

        {!items.length ? (
          <div className="empty-state">
            <div className="empty-icon"><Icon name="bag" size={28} /></div>
            <h4>Your bag is empty</h4>
            <p className="muted">Discover handcrafted pieces made to be worn and loved.</p>
            <button className="btn btn-primary" onClick={() => go('/shop')}>Start shopping</button>
          </div>
        ) : (
          <>
            <ShippingProgress />
            <div className="drawer-items">
              {items.map((i) => (
                <div key={`${i.product}-${i.size}`} className="line-item">
                  <Link to={`/product/${i.slug}`} onClick={closeDrawer} className="line-img"><img src={sized(i.image, 200)} alt={i.name} /></Link>
                  <div className="line-body">
                    <Link to={`/product/${i.slug}`} onClick={closeDrawer} className="line-name">{i.name}</Link>
                    <span className="muted small">Size {i.size}</span>
                    <div className="line-foot">
                      <QtyStepper value={i.qty} max={i.maxStock} onChange={(q) => updateQty(i.product, i.size, q)} />
                      <strong>{inr(i.price * i.qty)}</strong>
                    </div>
                  </div>
                  <button className="icon-btn sm" aria-label={`Remove ${i.name}`} onClick={() => removeItem(i.product, i.size)}><Icon name="close" size={16} /></button>
                </div>
              ))}
            </div>
            <div className="drawer-foot">
              <div className="sum-row"><span>Subtotal</span><strong>{inr(subtotal)}</strong></div>
              <p className="muted small">Shipping calculated at checkout · Cash on delivery available</p>
              <button className="btn btn-primary btn-block btn-lg" onClick={() => go('/checkout')}>
                Checkout securely <Icon name="arrowRight" size={18} />
              </button>
              <button className="btn btn-ghost btn-block" onClick={() => go('/cart')}>View bag</button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
