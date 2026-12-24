import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

const Stars = ({ n, size = 15 }) => (
  <span className="pr-stars" aria-label={`${n} out of 5 stars`} style={{ fontSize: size }}>
    {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= Math.round(n) ? 'on' : ''}>★</span>)}
  </span>
);

/** Customer reviews on the product page: summary, list, and a form for signed-in customers. */
export default function ProductReviews({ product }) {
  const { user } = useAuth();
  const location = useLocation();
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ rating: 5, title: '', text: '' });
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => { api.get(`/products/${product._id}/reviews`).then((r) => setList(r.data)).catch(() => setList([])); }, [product._id]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(`/products/${product._id}/reviews`, form);
      toast.success(data.message);
      setSent(true); setOpen(false);
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const count = list?.length || 0;
  const avg = count ? list.reduce((a, r) => a + r.rating, 0) / count : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: (list || []).filter((r) => r.rating === n).length }));

  return (
    <section className="section pr" id="reviews" aria-labelledby="pr-title">
      <div className="pr-head">
        <div>
          <span className="eyebrow">Customer reviews</span>
          <h2 id="pr-title">{count ? <>Rated {avg.toFixed(1)} <em>by {count} customer{count > 1 ? 's' : ''}</em></> : 'Be the first to review'}</h2>
        </div>
        {user ? (
          !sent && <button className="btn btn-outline btn-sm" onClick={() => setOpen((o) => !o)}><Icon name="edit" size={15} /> Write a review</button>
        ) : (
          <Link className="btn btn-outline btn-sm" to={`/login?redirect=${encodeURIComponent(location.pathname)}`}>Sign in to review</Link>
        )}
      </div>

      {count > 0 && (
        <div className="pr-summary">
          <div className="pr-big"><strong>{avg.toFixed(1)}</strong><Stars n={avg} size={18} /><span className="muted small">{count} review{count > 1 ? 's' : ''}</span></div>
          <div className="pr-dist">
            {dist.map((d) => (
              <div key={d.n} className="pr-bar"><span>{d.n}★</span><span className="pr-track"><span style={{ width: `${(d.c / count) * 100}%` }} /></span><span className="muted small">{d.c}</span></div>
            ))}
          </div>
        </div>
      )}

      {sent && <p className="pr-note"><Icon name="check" size={16} /> Thank you! Your review will appear here once it's approved.</p>}

      {open && (
        <form className="pr-form form-card stack" onSubmit={submit}>
          <div className="field">
            <span className="field-label">Your rating</span>
            <div className="pr-pick" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={form.rating === n} className={n <= form.rating ? 'on' : ''} onClick={() => setForm({ ...form, rating: n })} aria-label={`${n} star${n > 1 ? 's' : ''}`}>★</button>
              ))}
            </div>
          </div>
          <label className="field">Headline <span className="muted">(optional)</span><input value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Perfect fit for my sister's wedding" /></label>
          <label className="field">Your review<textarea rows={4} value={form.text} maxLength={2000} onChange={(e) => setForm({ ...form, text: e.target.value })} placeholder="Fabric, fit, finishing, delivery…" /></label>
          <div className="row gap"><button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Submit review'}</button><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}

      {count > 0 && (
        <ul className="pr-list">
          {list.map((r) => (
            <li key={r._id}>
              <div className="pr-top"><Stars n={r.rating} /><strong>{r.title}</strong></div>
              {r.text && <p>{r.text}</p>}
              <span className="muted small">{r.name}{r.verified && <span className="pr-verified"><Icon name="check" size={12} /> Verified buyer</span>} · {new Date(r.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</span>
              {r.reply && <p className="pr-reply"><strong>Karigari:</strong> {r.reply}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
