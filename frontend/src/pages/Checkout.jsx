import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

const STATES = ['Andhra Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu & Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Other'];

const loadAddress = () => {
  try {
    return JSON.parse(localStorage.getItem('karigari_address')) || {};
  } catch {
    return {};
  }
};

export default function Checkout() {
  useSeo(PAGE_META['/checkout']);
  const { user } = useAuth();
  const { items, subtotal, shipping, total, clear } = useCart();
  const navigate = useNavigate();
  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState(() => ({ fullName: user?.name || '', phone: user?.phone || '', address: '', city: '', state: '', pincode: '', ...loadAddress() }));

  if (!items.length) return <Navigate to="/cart" replace />;

  const field = (k) => ({
    value: form[k],
    onChange: (e) => { setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: undefined }); },
    'aria-invalid': !!errors[k],
  });

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Enter your full name';
    if (!/^\d{10}$/.test(form.phone)) e.phone = 'Enter a 10-digit mobile number';
    if (form.address.trim().length < 6) e.address = 'Enter house no., street and area';
    if (!form.city.trim()) e.city = 'Enter your city';
    if (!form.state) e.state = 'Select your state';
    if (!/^\d{6}$/.test(form.pincode)) e.pincode = 'Enter a 6-digit pincode';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return toast.error('Please check the highlighted fields');
    setPlacing(true);
    try {
      const { data: order } = await api.post('/orders', {
        items: items.map(({ product, size, qty }) => ({ product, size, qty })),
        shippingAddress: form,
      });
      localStorage.setItem('karigari_address', JSON.stringify(form));
      clear();
      navigate(`/orders/${order._id}`, { replace: true, state: { placed: true } });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setPlacing(false);
    }
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);

  return (
    <div className="container page">
      <div className="checkout-head">
        <Link to="/cart" className="link-arrow"><Icon name="arrowLeft" size={16} /> Back to bag</Link>
        <ol className="stepper-nav">
          <li className="done"><span>1</span> Bag</li>
          <li className="active"><span>2</span> Details</li>
          <li><span>3</span> Confirmed</li>
        </ol>
      </div>

      <div className="checkout-grid">
        <form id="checkout" className="checkout-form" onSubmit={submit} noValidate>
          <section className="form-card">
            <h3><span className="num">1</span> Contact</h3>
            <p className="muted">Ordering as <strong>{user?.email}</strong></p>
          </section>

          <section className="form-card">
            <h3><span className="num">2</span> Delivery address</h3>
            <div className="form-grid">
              <label className="field">Full name<input autoComplete="name" {...field('fullName')} /><Err k="fullName" /></label>
              <label className="field">Mobile number<input inputMode="numeric" maxLength={10} autoComplete="tel-national" {...field('phone')} /><Err k="phone" /></label>
              <label className="field span-2">Address<textarea rows={2} autoComplete="street-address" placeholder="House no., building, street, area" {...field('address')} /><Err k="address" /></label>
              <label className="field">City<input autoComplete="address-level2" {...field('city')} /><Err k="city" /></label>
              <label className="field">State
                <select {...field('state')} autoComplete="address-level1">
                  <option value="">Select state</option>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <Err k="state" />
              </label>
              <label className="field">Pincode<input inputMode="numeric" maxLength={6} autoComplete="postal-code" {...field('pincode')} /><Err k="pincode" /></label>
            </div>
          </section>

          <section className="form-card">
            <h3><span className="num">3</span> Payment</h3>
            <label className="pay-option active">
              <input type="radio" checked readOnly />
              <Icon name="cash" />
              <span><strong>Cash on delivery</strong><span className="muted small">Pay in cash or UPI when your order arrives</span></span>
            </label>
            <p className="muted small">Online payments coming soon.</p>
          </section>
        </form>

        <aside className="summary-card">
          <h3>Order summary</h3>
          <div className="summary-items">
            {items.map((i) => (
              <div key={`${i.product}-${i.size}`} className="summary-item">
                <span className="thumb"><img src={sized(i.image, 160)} alt="" /><span className="qty-dot">{i.qty}</span></span>
                <span className="grow"><strong>{i.name}</strong><span className="muted small">Size {i.size}</span></span>
                <span>{inr(i.price * i.qty)}</span>
              </div>
            ))}
          </div>
          <div className="sum-row"><span>Subtotal</span><span>{inr(subtotal)}</span></div>
          <div className="sum-row"><span>Shipping</span><span>{shipping ? inr(shipping) : <span className="ok">Free</span>}</span></div>
          <div className="sum-row total"><span>Total</span><span>{inr(total)}</span></div>
          <button form="checkout" className="btn btn-primary btn-block btn-lg" disabled={placing}>
            {placing ? 'Placing order…' : <>Place order · {inr(total)}</>}
          </button>
          <p className="muted small center"><Icon name="shield" size={14} /> Your details are only used to deliver this order.</p>
        </aside>
      </div>
    </div>
  );
}
