import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSite, whatsappLink } from '../context/SiteContext';
import Icon from '../components/Icon';
import { WhatsAppIcon } from '../components/AppChrome';
import { Accordion } from '../components/ui';
import { MEDIA, unsplash } from '../lib/media';
import { useSeo } from '../lib/seo';

const MODE_ICON = { 'Phone call': 'phone', WhatsApp: 'mail', 'Video call': 'video', 'Studio visit': 'store' };
const FAQ = [
  ['Is the consultation free?', 'A first conversation to understand what you need is free. If you go ahead, the designer will share a quote for the work.'],
  ['What can I ask about?', 'Anything design-related — outfit ideas, which fabric suits a design, bridal looks, colour combinations, fit problems with an existing garment.'],
  ['Can I share pictures?', 'Yes — attach up to 4 reference photos below, or send them on WhatsApp after you submit.'],
];

export default function Consult() {
  useSeo({ title: "Consult a fashion designer — call, WhatsApp or video | Karigari Jaipur", description: "Talk to a Karigari designer about bridal wear, occasion outfits, fabric and fit — by phone, WhatsApp, video or at our Jaipur studio.", path: '/consult' });
  const site = useSite();
  const { user } = useAuth();
  const [meta, setMeta] = useState({ topics: [], modes: [], timeSlots: [] });
  const [f, setF] = useState({ topic: '', mode: 'Phone call', preferredDate: '', timeSlot: '', budget: '', message: '', name: '', phone: '', email: '' });
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const fileInput = useRef();

  useEffect(() => {
    api.get('/consultations/meta').then((r) => setMeta(r.data)).catch(() => {});
  }, []);
  useEffect(() => {
    if (user) setF((p) => ({ ...p, name: p.name || user.name, phone: p.phone || user.phone || '', email: p.email || user.email }));
  }, [user]);

  const set = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const today = new Date().toISOString().slice(0, 10);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.topic) er.topic = 'Choose a topic';
    if (f.message.trim().length < 10) er.message = 'Tell us a little more (at least 10 characters)';
    if (f.name.trim().length < 2) er.name = 'Enter your name';
    if (!/^\d{10}$/.test(f.phone)) er.phone = 'Enter a 10-digit mobile number';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email';
    setErrors(er);
    if (Object.keys(er).length) return toast.error('Please complete the highlighted fields');
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => fd.append(k, v));
      files.forEach(({ file }) => fd.append('images', file));
      const { data } = await api.post('/consultations', fd);
      setDone(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const addFiles = (list) => {
    const ok = Array.from(list).filter((x) => x.type.startsWith('image/') && x.size <= 5 * 1024 * 1024);
    setFiles((p) => [...p, ...ok.slice(0, 4 - p.length).map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    if (fileInput.current) fileInput.current.value = '';
  };

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);

  return (
    <div className="consult-page">
      <section className="consult-hero">
        <img src={unsplash(MEDIA.catBespoke, 1800, 900)} alt="" />
        <div className="container consult-hero-copy">
          <span className="eyebrow light">Consult a designer</span>
          <h1>Not sure what to make?<br /><em>Let's design it together.</em></h1>
          <p>Talk to a Karigari designer about outfit ideas, fabrics, bridal looks or fit — by phone, WhatsApp, video or at the studio.</p>
        </div>
      </section>

      <div className="container consult-layout">
        <div>
          {done ? (
            <div className="book-done">
              <div className="success-icon"><Icon name="check" size={32} stroke={2.5} /></div>
              <span className="eyebrow">Request received</span>
              <h2>A designer will reach out soon.</h2>
              <div className="book-code"><span>Reference</span><strong>{done.code}</strong></div>
              <div className="row gap center-row">
                <a className="btn btn-primary" href={whatsappLink(site.whatsapp, `Hi! My consultation reference is ${done.code}. Sharing my design references here.`)} target="_blank" rel="noreferrer"><WhatsAppIcon size={18} /> Send photos on WhatsApp</a>
                <Link to="/book" className="btn btn-outline">Book a tailor visit</Link>
              </div>
            </div>
          ) : (
            <form className="book-card" onSubmit={submit} noValidate>
              <h2>What would you like help with?</h2>
              <div className="topic-row">
                {meta.topics.map((t) => <button type="button" key={t} className={`topic-opt ${f.topic === t ? 'active' : ''}`} onClick={() => set('topic', t)} aria-pressed={f.topic === t}>{t}</button>)}
              </div>
              <Err k="topic" />

              <h2 className="mt-lg">How should we talk?</h2>
              <div className="mode-grid">
                {meta.modes.map((m) => (
                  <button type="button" key={m} className={`mode ${f.mode === m ? 'active' : ''}`} onClick={() => set('mode', m)}>
                    <Icon name={MODE_ICON[m] || 'phone'} size={20} /> {m}
                  </button>
                ))}
              </div>

              <div className="form-grid mt">
                <label className="field"><span className="field-label">Preferred date <span className="muted">(optional)</span></span><input type="date" min={today} value={f.preferredDate} onChange={(e) => set('preferredDate', e.target.value)} /></label>
                <label className="field"><span className="field-label">Time <span className="muted">(optional)</span></span>
                  <select value={f.timeSlot} onChange={(e) => set('timeSlot', e.target.value)}>
                    <option value="">Any time</option>
                    {meta.timeSlots.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <label className="field span-2"><span className="field-label">Budget <span className="muted">(optional)</span></span><input value={f.budget} onChange={(e) => set('budget', e.target.value)} placeholder="e.g. ₹5,000 – ₹10,000" /></label>
                <label className="field span-2">Tell us about it<textarea rows={4} value={f.message} onChange={(e) => set('message', e.target.value)} aria-invalid={!!errors.message} placeholder="Occasion, the look you have in mind, colours, timeline…" /><Err k="message" /></label>
              </div>

              <div className="design-up">
                <button type="button" className="dropzone" onClick={() => files.length < 4 && fileInput.current.click()} disabled={files.length >= 4}>
                  <Icon name="upload" size={22} />
                  <strong>Add reference photos <span className="muted">(optional)</span></strong>
                  <span className="muted small">Up to 4 images · 5MB each</span>
                </button>
                <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
                {files.length > 0 && (
                  <div className="previews">
                    {files.map((x, i) => (
                      <div key={x.preview} className="preview">
                        <img src={x.preview} alt="" />
                        <div className="preview-actions"><button type="button" aria-label="Remove" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}><Icon name="close" size={14} /></button></div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <h2 className="mt-lg">Your details</h2>
              <div className="form-grid">
                <label className="field">Full name<input value={f.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} autoComplete="name" /><Err k="name" /></label>
                <label className="field">Mobile number<input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} aria-invalid={!!errors.phone} autoComplete="tel-national" /><Err k="phone" /></label>
                <label className="field span-2"><span className="field-label">Email <span className="muted">(optional)</span></span><input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} autoComplete="email" /><Err k="email" /></label>
              </div>
              <button className="btn btn-primary btn-lg btn-block mt" disabled={busy}>{busy ? 'Sending…' : 'Request a consultation'} <Icon name="arrowRight" size={16} /></button>
            </form>
          )}
        </div>

        <aside className="book-side">
          <div className="book-side-card">
            <h3>Good to know</h3>
            {FAQ.map(([q, a]) => <Accordion key={q} title={q}><p>{a}</p></Accordion>)}
          </div>
          <a className="book-side-wa" href={whatsappLink(site.whatsapp, 'Hi! I would like to consult a designer.')} target="_blank" rel="noreferrer">
            <WhatsAppIcon size={22} />
            <span><strong>Prefer to chat?</strong><span>Message a designer on WhatsApp</span></span>
          </a>
        </aside>
      </div>
    </div>
  );
}
