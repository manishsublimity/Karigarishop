import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, Field, Toggle, HelpBox } from './kit';

/** Tailoring service → Areas & time slots: where we do home visits and when. */
export default function ServiceAreas() {
  const [s, setS] = useState(null);
  const [saved, setSaved] = useState('');
  const [newPin, setNewPin] = useState({ pincode: '', area: '' });
  const [newSlot, setNewSlot] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = (d) => ({ city: d.city, pincodes: d.pincodes, timeSlots: d.timeSlots, minLeadDays: d.minLeadDays });

  useEffect(() => { api.get('/admin/settings').then((r) => { setS(pick(r.data)); setSaved(JSON.stringify(pick(r.data))); }).catch((e) => toast.error(errMsg(e))); }, []);
  if (!s) return <Loader />;
  const dirty = saved !== JSON.stringify(s);

  const addPin = () => {
    if (!/^\d{6}$/.test(newPin.pincode)) return toast.error('Pincode must be 6 digits');
    if (s.pincodes.some((p) => p.pincode === newPin.pincode)) return toast.error('Already in the list');
    setS({ ...s, pincodes: [...s.pincodes, { ...newPin, active: true }] });
    setNewPin({ pincode: '', area: '' });
    return undefined;
  };
  const updPin = (i, patch) => setS({ ...s, pincodes: s.pincodes.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
  const addSlot = () => { if (newSlot.trim()) { setS({ ...s, timeSlots: [...s.timeSlots, newSlot.trim()] }); setNewSlot(''); } };

  const save = async () => {
    setBusy(true);
    try { const { data } = await api.put('/admin/settings', s); setS(pick(data)); setSaved(JSON.stringify(pick(data))); toast.success('Saved'); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHead title="Areas & time slots" sub="Where tailors visit for measurements, and the visit times customers can pick when they book." />
      <HelpBox>Phone, WhatsApp and email are set once in <Link className="alink" to="/admin/settings/brand">Settings → Logo, name & contact</Link>.</HelpBox>
      <div className="grid-2">
        <Card title="Areas we visit" icon="pin" sub="Bookings are accepted only from active pincodes.">
          <div className="stack">
            <Field label="City"><input className="fi" value={s.city} onChange={(e) => setS({ ...s, city: e.target.value })} /></Field>
            <div className="area-list">
              {s.pincodes.map((p, i) => (
                <div key={p.pincode} className={`area-row ${p.active ? '' : 'off'}`}>
                  <strong>{p.pincode}</strong>
                  <input className="fi" value={p.area} onChange={(e) => updPin(i, { area: e.target.value })} placeholder="Area name" aria-label={`Area for ${p.pincode}`} />
                  <Toggle checked={p.active} onChange={(v) => updPin(i, { active: v })} />
                  <button type="button" className="ab ab-sm ab-icon ab-ghost ab-danger" aria-label={`Remove ${p.pincode}`} onClick={() => setS({ ...s, pincodes: s.pincodes.filter((_, j) => j !== i) })}><Icon name="trash" size={14} /></button>
                </div>
              ))}
            </div>
            <div className="area-row add">
              <input className="fi" value={newPin.pincode} onChange={(e) => setNewPin({ ...newPin, pincode: e.target.value.replace(/\D/g, '') })} maxLength={6} inputMode="numeric" placeholder="Pincode" aria-label="New pincode" />
              <input className="fi" value={newPin.area} onChange={(e) => setNewPin({ ...newPin, area: e.target.value })} placeholder="Area name (e.g. Malviya Nagar)" onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPin())} aria-label="New area name" />
              <button type="button" className="ab ab-dark" onClick={addPin}><Icon name="plus" size={14} /> Add</button>
            </div>
            <p className="fld-help">Switched-off pincodes stay in the list, but customers there can't book.</p>
          </div>
        </Card>
        <Card title="Visit time slots" icon="clock">
          <div className="stack">
            <div className="chips2">
              {s.timeSlots.map((t, i) => (
                <span key={t} className="chip2" style={{ cursor: 'default' }}>{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => setS({ ...s, timeSlots: s.timeSlots.filter((_, j) => j !== i) })}><Icon name="close" size={12} /></button></span>
              ))}
            </div>
            <div className="row" style={{ flexWrap: 'nowrap' }}>
              <input className="fi" value={newSlot} onChange={(e) => setNewSlot(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSlot())} placeholder="e.g. 7:00 – 8:30 PM" aria-label="New time slot" />
              <button type="button" className="ab ab-dark" onClick={addSlot}><Icon name="plus" size={14} /> Add</button>
            </div>
            <Field label="Earliest booking" help="How soon a customer can book a visit.">
              <select className="fi" value={s.minLeadDays} onChange={(e) => setS({ ...s, minLeadDays: Number(e.target.value) })}>
                {[0, 1, 2, 3].map((n) => <option key={n} value={n}>{n === 0 ? 'Same day' : `${n} day${n > 1 ? 's' : ''} ahead`}</option>)}
              </select>
            </Field>
          </div>
        </Card>
      </div>
      <div className="savebar">
        <span className="grow">{dirty ? <span className="dirty">● Unsaved changes</span> : 'All changes saved'}</span>
        <button className="ab ab-primary" onClick={save} disabled={!dirty || busy}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
    </div>
  );
}
