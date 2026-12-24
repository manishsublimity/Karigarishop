import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api, { errMsg } from '../api/client';
import Icon from '../components/Icon';
import { useSite, whatsappLink } from '../context/SiteContext';
import { useSeo } from '../lib/seo';

// Customer-facing stages (Cancelled is shown separately)
const FLOW = ['New', 'Confirmed', 'Assigned', 'Measurement & pickup', 'In stitching', 'Trial & quality check', 'Packed', 'Out for delivery', 'Delivered'];
const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export function BookingTimeline({ b }) {
  const idx = FLOW.indexOf(b.status);
  return (
    <div className="track-card">
      <div className="track-top">
        <div>
          <span className="eyebrow">Booking {b.code}</span>
          <h2>{b.quantity} × {b.garment}</h2>
          <p className="muted">Visit {fmt(b.date)} · {b.timeSlot} · {b.area}</p>
        </div>
        <span className={`status ${b.status === 'Cancelled' ? 'status-cancelled' : b.status === 'Delivered' ? 'status-delivered' : 'status-processing'}`}>{b.status}</span>
      </div>

      {b.status !== 'Cancelled' && (
        <>
          <div className="track-bar"><span style={{ width: `${b.progress}%` }} /></div>
          <div className="track-facts">
            <div><span>Tailor</span><strong>{b.assignedTo?.name || 'Being assigned'}</strong></div>
            <div><span>Ready by</span><strong>{fmt(b.estimatedCompletion)}</strong></div>
            <div><span>Delivery</span><strong>{b.deliveredAt ? `Delivered ${fmt(b.deliveredAt)}` : fmt(b.deliveryDate)}</strong></div>
          </div>
          <ol className="stage-list">
            {FLOW.map((s, i) => {
              const ev = [...b.timeline].reverse().find((e) => e.status === s);
              return (
                <li key={s} className={i < idx ? 'done' : i === idx ? 'current' : ''}>
                  <span className="stage-dot">{i < idx ? <Icon name="check" size={12} stroke={3} /> : null}</span>
                  <span><strong>{s}</strong>{ev && <span className="muted small"> · {fmt(ev.at)}{ev.note ? ` — ${ev.note}` : ''}</span>}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

export default function Track() {
  useSeo({ title: "Track your tailoring booking | Karigari", description: "Check the live status of your Karigari doorstep tailoring booking with your booking ID and mobile number.", path: '/track' });
  const site = useSite();
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [phone, setPhone] = useState('');
  const [b, setB] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setError(''), [code, phone]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.get('/bookings/track', { params: { code: code.trim(), phone } });
      setB(data);
    } catch (err) {
      setB(null);
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container page track-page">
      <span className="eyebrow">Track your booking</span>
      <h1 className="page-title">Where's my outfit?</h1>
      <form className="track-form" onSubmit={submit}>
        <label className="field">Booking ID<input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="KT-XXXXXX" required /></label>
        <label className="field">Mobile number<input inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="Used while booking" required /></label>
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Checking…' : 'Track'}</button>
      </form>
      {error && <p className="field-error mt">{error}</p>}
      {b && <BookingTimeline b={b} />}
      <p className="muted small mt-lg">
        Lost your booking ID? <a className="link-u" href={whatsappLink(site.whatsapp, 'Hi! I need help finding my booking.')} target="_blank" rel="noreferrer">Ask us on WhatsApp</a> or <Link className="link-u" to="/account">sign in</Link> to see all your bookings.
      </p>
    </div>
  );
}
