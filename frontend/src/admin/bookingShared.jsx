import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Icon from '../components/Icon';

export const STAGES = ['New', 'Confirmed', 'Assigned', 'Measurement & pickup', 'In stitching', 'Trial & quality check', 'Packed', 'Out for delivery', 'Delivered', 'Cancelled'];
export const STAFF_STAGES = ['Assigned', 'Measurement & pickup', 'In stitching', 'Trial & quality check', 'Packed', 'Out for delivery', 'Delivered'];

// Who can fill each slot on a booking (an owner/manager can fill any of them)
export const CREW = [
  { key: 'tailor', label: 'Tailor (lead)', icon: 'scissors', roles: ['tailor', 'designer', 'admin', 'manager'] },
  { key: 'designer', label: 'Designer', icon: 'sparkle', roles: ['designer', 'admin', 'manager'] },
  { key: 'measurer', label: 'Measurement & pickup', icon: 'measure', roles: ['measurer', 'tailor', 'admin', 'manager'] },
  { key: 'delivery', label: 'Delivery', icon: 'truck', roles: ['delivery', 'measurer', 'admin', 'manager'] },
];

const BUILT_IN = ['admin', 'manager', 'designer', 'tailor', 'measurer', 'delivery'];

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
const toInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const stageClass = (s) =>
  s === 'Delivered' ? 'status-delivered' : s === 'Cancelled' ? 'status-cancelled' : ['New', 'Confirmed'].includes(s) ? 'status-pending' : 'status-processing';

export function progressOf(status) {
  if (status === 'Cancelled') return 0;
  return Math.round((STAGES.indexOf(status) / (STAGES.length - 2)) * 100);
}

export function isOverdue(b) {
  return b.estimatedCompletion && !['Delivered', 'Cancelled'].includes(b.status) && new Date(b.estimatedCompletion) < new Date(new Date().toDateString());
}

/**
 * Booking detail drawer — used by the admin Bookings page and the staff "My work" page.
 * `mode` = 'admin' (everything) | 'staff' (status, dates, notes only)
 */
export function BookingDrawer({ id, mode = 'admin', team = [], onClose, onSaved }) {
  const base = mode === 'admin' ? '/admin/bookings' : '/staff/bookings';
  const [b, setB] = useState(null);
  const [form, setForm] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    setB(null);
    api.get(`${base}/${id}`).then((r) => {
      setB(r.data);
      setForm({
        status: r.data.status,
        assignedTo: r.data.assignedTo?._id || '',
        crew: { designer: r.data.crew?.designer?._id || '', measurer: r.data.crew?.measurer?._id || '', delivery: r.data.crew?.delivery?._id || '' },
        estimatedCompletion: toInput(r.data.estimatedCompletion),
        pickupDate: toInput(r.data.pickupDate),
        packagingDate: toInput(r.data.packagingDate),
        deliveryDate: toInput(r.data.deliveryDate),
        quotedPrice: r.data.quotedPrice ?? '',
        priority: r.data.priority,
        internalNotes: r.data.internalNotes || '',
      });
    }).catch((e) => toast.error(errMsg(e)));
  }, [id, base]);

  useEffect(() => {
    if (!id) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [id, onClose]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setBusy(true);
    try {
      const payload = {
        status: form.status,
        estimatedCompletion: form.estimatedCompletion || null,
        pickupDate: form.pickupDate || null,
        packagingDate: form.packagingDate || null,
        deliveryDate: form.deliveryDate || null,
        internalNotes: form.internalNotes,
        ...(note.trim() && { note: note.trim() }),
        ...(mode === 'admin' && { assignedTo: form.assignedTo || null, crew: form.crew, quotedPrice: form.quotedPrice, priority: form.priority }),
      };
      const { data } = await api.patch(`${base}/${id}`, payload);
      setB(data);
      setNote('');
      toast.success('Booking updated');
      onSaved?.(data);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const stages = mode === 'admin' ? STAGES : Array.from(new Set([b?.status, ...STAFF_STAGES].filter(Boolean)));

  return (
    <>
      <div className={`sheet-backdrop ${id ? 'show' : ''}`} onClick={onClose} />
      <aside className={`side-sheet right booking-drawer ${id ? 'open' : ''}`} aria-hidden={!id} aria-label="Booking details">
        <div className="sheet-head">
          <h3>{b ? b.code : 'Booking'}</h3>
          <button className="icon-btn" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
        </div>
        {!b ? (
          <div className="sheet-body"><p className="muted">Loading…</p></div>
        ) : (
          <div className="sheet-body bd">
            <div className="bd-top">
              <span className={`status ${stageClass(b.status)}`}>{b.status}</span>
              {b.priority === 'Urgent' && <span className="status status-cancelled">Urgent</span>}
              {isOverdue(b) && <span className="status status-cancelled">Overdue</span>}
            </div>
            <div className="track-bar"><span style={{ width: `${progressOf(b.status)}%` }} /></div>

            <section className="bd-sec">
              <h4>Job</h4>
              <p className="bd-big">{b.quantity} × {b.garment} <span className="muted">· {b.forWhom}</span></p>
              <ul className="bd-facts">
                <li><span>Fabric</span>{b.fabric === 'have' ? 'Customer has fabric — pick up' : 'Needs fabric — bring swatches'}</li>
                <li><span>Design</span>{b.design === 'have' ? 'Customer has a design' : 'Needs design help'}</li>
                <li><span>Measure</span>{b.measurement === 'sample' ? 'Copy a sample garment' : 'Measure at home'}</li>
                {b.notes && <li><span>Notes</span>{b.notes}</li>}
                {b.designLink && <li><span>Link</span><a className="link-u" href={b.designLink} target="_blank" rel="noreferrer">Open design link</a></li>}
              </ul>
              {b.designImages?.length > 0 && (
                <div className="bd-images">
                  {b.designImages.map((im) => <a key={im.public_id} href={im.url} target="_blank" rel="noreferrer"><img src={im.url} alt="Design reference" /></a>)}
                </div>
              )}
            </section>

            <section className="bd-sec">
              <h4>Visit</h4>
              <ul className="bd-facts">
                <li><span>When</span>{new Date(b.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · {b.timeSlot}</li>
                <li><span>Customer</span>{b.name}</li>
                <li><span>Phone</span><a className="link-u" href={`tel:+91${b.phone}`}>{b.phone}</a> · <a className="link-u" href={`https://wa.me/91${b.phone}`} target="_blank" rel="noreferrer">WhatsApp</a></li>
                {b.email && <li><span>Email</span>{b.email}</li>}
                <li><span>Address</span>{b.address}{b.landmark ? `, ${b.landmark}` : ''}, {b.area} {b.pincode}</li>
              </ul>
              <a className="btn btn-outline btn-sm" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.address} ${b.area} ${b.pincode} ${b.city}`)}`} target="_blank" rel="noreferrer"><Icon name="pin" size={15} /> Open in Maps</a>
            </section>

            <section className="bd-sec">
              <h4>Team on this job</h4>
              {mode === 'admin' ? (
                <div className="crew">
                  {CREW.map((c) => {
                    const val = c.key === 'tailor' ? form.assignedTo : form.crew?.[c.key];
                    const onPick = (e) => (c.key === 'tailor' ? setForm((f) => ({ ...f, assignedTo: e.target.value })) : setForm((f) => ({ ...f, crew: { ...f.crew, [c.key]: e.target.value } })));
                    const people = team.filter((t) => t.active && (c.roles.includes(t.role) || !BUILT_IN.includes(t.role)));
                    return (
                      <label key={c.key} className="crew-slot">
                        <span><Icon name={c.icon} size={14} /> {c.label}</span>
                        <select className="fi" value={val || ''} onChange={onPick}>
                          <option value="">— Nobody yet —</option>
                          {people.map((t) => <option key={t._id} value={t._id}>{t.name} · {t.workload?.open ?? 0} open</option>)}
                        </select>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <ul className="bd-facts">
                  {CREW.map((c) => { const p = c.key === 'tailor' ? b.assignedTo : b.crew?.[c.key]; return <li key={c.key}><span>{c.label}</span>{p?.name || '—'}</li>; })}
                </ul>
              )}
            </section>

            <section className="bd-sec">
              <h4>Update</h4>
              <div className="form-grid">
                <label className="field">Status
                  <select value={form.status} onChange={set('status')}>{stages.map((s) => <option key={s}>{s}</option>)}</select>
                </label>
                <label className="field">Pickup date<input type="date" value={form.pickupDate} onChange={set('pickupDate')} /></label>
                <label className="field">Ready by (ETA)<input type="date" value={form.estimatedCompletion} onChange={set('estimatedCompletion')} /></label>
                <label className="field">Packaging date<input type="date" value={form.packagingDate} onChange={set('packagingDate')} /></label>
                <label className="field">Delivery date<input type="date" value={form.deliveryDate} onChange={set('deliveryDate')} /></label>
                {mode === 'admin' && (
                  <>
                    <label className="field">Quote (₹)<input type="number" min="0" value={form.quotedPrice} onChange={set('quotedPrice')} placeholder={b.quotedPrice ? inr(b.quotedPrice) : 'After visit'} /></label>
                    <label className="field">Priority
                      <select value={form.priority} onChange={set('priority')}><option>Normal</option><option>Urgent</option></select>
                    </label>
                  </>
                )}
                <label className="field span-2"><span className="field-label">Add to timeline <span className="muted">(customer can see this)</span></span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Fabric picked up, cutting tomorrow" /></label>
                <label className="field span-2"><span className="field-label">Internal notes <span className="muted">(team only)</span></span><textarea rows={2} value={form.internalNotes} onChange={set('internalNotes')} /></label>
              </div>
              <button className="btn btn-primary btn-block" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </section>

            <section className="bd-sec">
              <h4>Timeline</h4>
              <ol className="bd-timeline">
                {[...b.timeline].reverse().map((e, i) => (
                  <li key={i}>
                    <strong>{e.status}</strong>{e.note && <span> — {e.note}</span>}
                    <span className="muted small">{fmtDateTime(e.at)}{e.by ? ` · ${e.by}` : ''}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </aside>
    </>
  );
}
