import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSite, whatsappLink } from '../context/SiteContext';
import Icon from '../components/Icon';
import { WhatsAppIcon } from '../components/AppChrome';
import { useSeo, serviceLd, breadcrumbLd } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

const STEPS = ['What', 'Fabric & design', 'When & where', 'Your details'];
const WHO = ['Women', 'Men', 'Kids'];
const DRAFT_KEY = 'karigari_booking_draft';
const MAX_IMAGES = 4;

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayLabel = (d) => ({
  dow: d.toLocaleDateString('en-IN', { weekday: 'short' }),
  day: d.getDate(),
  mon: d.toLocaleDateString('en-IN', { month: 'short' }),
});

function Choice({ active, onClick, icon, title, text }) {
  return (
    <button type="button" className={`choice ${active ? 'active' : ''}`} onClick={onClick} aria-pressed={active}>
      {icon && <span className="choice-icon"><Icon name={icon} size={20} /></span>}
      <span className="choice-body"><strong>{title}</strong>{text && <span>{text}</span>}</span>
      <span className="choice-tick"><Icon name="check" size={14} stroke={3} /></span>
    </button>
  );
}

export default function BookTailor() {
  const site = useSite();
  useSeo({ ...PAGE_META['/book'], path: '/book', jsonLd: [serviceLd(site, 'Doorstep tailoring', PAGE_META['/book'].description, '/book'), breadcrumbLd([{ label: 'Home', to: '/' }, { label: 'Book a tailor', to: '/book' }])] }, [site.city]);
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [meta, setMeta] = useState({ garments: [], timeSlots: [], minLeadDays: 0 });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [pinState, setPinState] = useState(null);
  const [files, setFiles] = useState([]); // [{file, preview}]
  const fileInput = useRef();
  const topRef = useRef();

  const [f, setF] = useState(() => {
    let draft = {};
    try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {}; } catch { /* ignore */ }
    return {
      forWhom: 'Women', garment: '', quantity: 1, fabric: '', design: '', designLink: '', measurement: 'visit',
      date: '', timeSlot: '', pincode: '', address: '', landmark: '',
      name: '', phone: '', email: '', notes: '',
      ...draft,
      ...(WHO.includes(params.get('for')) && { forWhom: params.get('for') }),
      ...(params.get('garment') && { garment: params.get('garment') }),
      ...(params.get('pincode') && { pincode: params.get('pincode') }),
    };
  });

  useEffect(() => {
    api.get('/bookings/meta').then((r) => setMeta(r.data)).catch(() => {});
  }, []);

  // prefill contact details for signed-in customers
  useEffect(() => {
    if (user) setF((p) => ({ ...p, name: p.name || user.name, phone: p.phone || user.phone || '', email: p.email || user.email }));
  }, [user]);

  // keep a draft so a refresh / accidental back doesn't lose the form
  useEffect(() => {
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(f)); } catch { /* ignore */ }
  }, [f]);

  // live pincode check
  useEffect(() => {
    if (!/^\d{6}$/.test(f.pincode)) return setPinState(null);
    let alive = true;
    setPinState({ checking: true });
    api.get(`/site/pincode/${f.pincode}`).then((r) => alive && setPinState(r.data)).catch(() => alive && setPinState(null));
    return () => { alive = false; };
  }, [f.pincode]);

  useEffect(() => () => files.forEach((x) => URL.revokeObjectURL(x.preview)), []); // eslint-disable-line react-hooks/exhaustive-deps

  // garments depend on who it's for; switching clears a choice that isn't in the new list
  const garments = meta.garmentsBy?.[f.forWhom] || meta.garments;
  const pickWho = (w) => setF((p) => ({ ...p, forWhom: w, garment: (meta.garmentsBy?.[w] || []).includes(p.garment) ? p.garment : '' }));
  useEffect(() => {
    if (meta.garmentsBy && f.garment && !(meta.garmentsBy[f.forWhom] || []).includes(f.garment)) setF((p) => ({ ...p, garment: '' }));
  }, [meta.garmentsBy]); // eslint-disable-line react-hooks/exhaustive-deps

  // hide the sticky action bar while typing on phones (keyboard open) so it never covers a field
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const isField = (el) => el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    const on = (e) => isField(e.target) && setTyping(true);
    const off = () => setTimeout(() => setTyping(isField(document.activeElement)), 50);
    document.addEventListener('focusin', on);
    document.addEventListener('focusout', off);
    return () => { document.removeEventListener('focusin', on); document.removeEventListener('focusout', off); };
  }, []);

  const set = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const days = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() + (meta.minLeadDays || 0));
    return Array.from({ length: 14 }, (_, i) => new Date(start.getTime() + i * 864e5));
  }, [meta.minLeadDays]);

  const validate = (s) => {
    const e = {};
    if (s === 0) {
      if (!f.garment) e.garment = 'Choose what you want stitched';
      if (!(f.quantity >= 1)) e.quantity = 'At least 1';
    }
    if (s === 1) {
      if (!f.fabric) e.fabric = 'Tell us about the fabric';
      if (!f.design) e.design = 'Tell us about the design';
    }
    if (s === 2) {
      if (!f.date) e.date = 'Pick a visit date';
      if (!f.timeSlot) e.timeSlot = 'Pick a time slot';
      if (!/^\d{6}$/.test(f.pincode)) e.pincode = 'Enter a 6-digit pincode';
      else if (pinState && !pinState.checking && !pinState.serviceable) e.pincode = `We don't visit ${f.pincode} yet`;
      if (f.address.trim().length < 8) e.address = 'Enter house no., street and area';
    }
    if (s === 3) {
      if (f.name.trim().length < 2) e.name = 'Enter your name';
      if (!/^\d{10}$/.test(f.phone)) e.phone = 'Enter a 10-digit mobile number';
      if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    }
    setErrors(e);
    return !Object.keys(e).length;
  };

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const next = () => {
    if (!validate(step)) return toast.error('Please complete the highlighted fields');
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
    scrollTop();
    return undefined;
  };
  const back = () => {
    setStep((s) => Math.max(0, s - 1));
    scrollTop();
  };

  const addFiles = (list) => {
    const ok = Array.from(list).filter((x) => x.type.startsWith('image/') && x.size <= 5 * 1024 * 1024);
    if (ok.length < list.length) toast.error('Only images up to 5MB');
    const room = MAX_IMAGES - files.length;
    setFiles((p) => [...p, ...ok.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    if (fileInput.current) fileInput.current.value = '';
  };

  const submit = async () => {
    for (let s = 0; s < STEPS.length; s++) {
      if (!validate(s)) {
        setStep(s);
        return toast.error('Please complete the highlighted fields');
      }
    }
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => fd.append(k, String(v ?? '')));
      files.forEach(({ file }) => fd.append('images', file));
      const { data } = await api.post('/bookings', fd);
      setDone(data);
      sessionStorage.removeItem(DRAFT_KEY);
      scrollTop();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  if (done) {
    const msg = `Hi Karigari! I just booked a tailor. Booking ID: ${done.code}`;
    return (
      <div className="container page book-page" ref={topRef}>
        <div className="book-done">
          <div className="success-icon"><Icon name="check" size={32} stroke={2.5} /></div>
          <span className="eyebrow">Booking received</span>
          <h1>See you on {new Date(done.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}.</h1>
          <p className="muted">Our team will call to confirm your {done.timeSlot} visit in {done.area}.</p>
          <div className="book-code">
            <span>Your booking ID</span>
            <strong>{done.code}</strong>
          </div>
          <div className="row gap center-row">
            <Link to={`/track?code=${done.code}`} className="btn btn-primary">Track booking</Link>
            <a href={whatsappLink(site.whatsapp, msg)} target="_blank" rel="noreferrer" className="btn btn-outline"><WhatsAppIcon size={18} /> Share on WhatsApp</a>
          </div>
          <Link to="/" className="link-arrow mt">Back to home</Link>
        </div>
      </div>
    );
  }

  const Err = ({ k }) => (errors[k] ? <span className="field-error">{errors[k]}</span> : null);
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className={`book-page ${typing ? 'is-typing' : ''}`} ref={topRef}>
      <header className="book-hero">
        <div className="container">
          <span className="eyebrow light">Book a tailor</span>
          <h1>A tailor at your door, <em>in four steps.</em></h1>
          <p>Home measurement · Fabric pickup · Doorstep delivery · {site.city}</p>
        </div>
      </header>

      <div className="container book-layout">
        <div className="book-main">
          <ol className="book-steps" aria-label="Booking steps">
            {STEPS.map((s, i) => (
              <li key={s} className={i === step ? 'active' : i < step ? 'done' : ''}>
                <button type="button" onClick={() => i < step && setStep(i)} disabled={i > step}>
                  <span>{i < step ? <Icon name="check" size={13} stroke={3} /> : i + 1}</span>{s}
                </button>
              </li>
            ))}
          </ol>
          <div className="book-progress"><span style={{ width: `${progress}%` }} /></div>

          <div className="book-card" key={step}>
            {step === 0 && (
              <>
                <h2>What would you like stitched?</h2>
                <div className="seg seg-block" role="tablist" aria-label="Who is it for">
                  {WHO.map((w) => <button type="button" role="tab" aria-selected={f.forWhom === w} key={w} className={f.forWhom === w ? 'active' : ''} onClick={() => pickWho(w)}>{w}</button>)}
                </div>
                <div className="garment-picks" key={f.forWhom}>
                  {garments.map((g, i) => (
                    <button type="button" key={g} style={{ '--i': i }} className={`gpick ${f.garment === g ? 'active' : ''}`} onClick={() => set('garment', g)} aria-pressed={f.garment === g}>
                      {f.garment === g && <Icon name="check" size={14} stroke={2.6} />}{g}
                    </button>
                  ))}
                </div>
                <Err k="garment" />
                <div className="qty-line">
                  <span><strong>How many pieces?</strong><span className="muted small">Roughly is fine — we'll confirm at the visit.</span></span>
                  <div className="stepper">
                    <button type="button" aria-label="Fewer" onClick={() => set('quantity', Math.max(1, f.quantity - 1))}><Icon name="minus" size={14} /></button>
                    <span>{f.quantity}</span>
                    <button type="button" aria-label="More" onClick={() => set('quantity', Math.min(50, f.quantity + 1))}><Icon name="plus" size={14} /></button>
                  </div>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2>Fabric</h2>
                <div className="choice-grid">
                  <Choice active={f.fabric === 'have'} onClick={() => set('fabric', 'have')} icon="layers" title="I have the fabric" text="We'll pick it up during the visit." />
                  <Choice active={f.fabric === 'need'} onClick={() => set('fabric', 'need')} icon="sparkle" title="I don't have fabric" text="Our tailor brings swatches to choose from." />
                </div>
                <Err k="fabric" />

                <h2 className="mt-lg">Design</h2>
                <div className="choice-grid">
                  <Choice active={f.design === 'have'} onClick={() => set('design', 'have')} icon="upload" title="I have a design" text="Share photos, a screenshot or a link." />
                  <Choice active={f.design === 'need'} onClick={() => set('design', 'need')} icon="edit" title="Help me design it" text="We'll suggest styles at the visit." />
                </div>
                <Err k="design" />

                {f.design === 'have' && (
                  <div className="design-up">
                    <button type="button" className="dropzone" onClick={() => files.length < MAX_IMAGES && fileInput.current.click()} disabled={files.length >= MAX_IMAGES}>
                      <Icon name="upload" size={22} />
                      <strong>Add design photos</strong>
                      <span className="muted small">Up to {MAX_IMAGES} images · 5MB each</span>
                    </button>
                    <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
                    {files.length > 0 && (
                      <div className="previews">
                        {files.map((x, i) => (
                          <div key={x.preview} className="preview">
                            <img src={x.preview} alt="" />
                            <div className="preview-actions">
                              <button type="button" aria-label="Remove" onClick={() => setFiles((p) => { URL.revokeObjectURL(p[i].preview); return p.filter((_, j) => j !== i); })}><Icon name="close" size={14} /></button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="field">Or paste a link <span className="muted">(Instagram, Pinterest…)</span>
                      <input value={f.designLink} onChange={(e) => set('designLink', e.target.value)} placeholder="https://" />
                    </label>
                  </div>
                )}

                <h2 className="mt-lg">Measurements</h2>
                <div className="choice-grid">
                  <Choice active={f.measurement === 'visit'} onClick={() => set('measurement', 'visit')} icon="ruler" title="Measure me at home" text="Our tailor takes measurements." />
                  <Choice active={f.measurement === 'sample'} onClick={() => set('measurement', 'sample')} icon="return" title="Copy a well-fitting garment" text="We'll pick up a sample piece." />
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2>When should we visit?</h2>
                <div className="day-strip" role="listbox" aria-label="Visit date">
                  {days.map((d) => {
                    const v = ymd(d);
                    const l = dayLabel(d);
                    return (
                      <button type="button" key={v} role="option" aria-selected={f.date === v} className={`day ${f.date === v ? 'active' : ''}`} onClick={() => set('date', v)}>
                        <span>{l.dow}</span><strong>{l.day}</strong><span>{l.mon}</span>
                      </button>
                    );
                  })}
                </div>
                <Err k="date" />
                <div className="slot-grid">
                  {meta.timeSlots.map((s) => (
                    <button type="button" key={s} className={`slot ${f.timeSlot === s ? 'active' : ''}`} onClick={() => set('timeSlot', s)}>
                      <Icon name="clock" size={15} /> {s}
                    </button>
                  ))}
                </div>
                <Err k="timeSlot" />

                <h2 className="mt-lg">Where?</h2>
                <div className="form-grid">
                  <label className="field">
                    Pincode
                    <input inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} aria-invalid={!!errors.pincode} placeholder="302017" />
                    {pinState?.checking && <span className="muted small">Checking…</span>}
                    {pinState && !pinState.checking && pinState.serviceable && <span className="pin-good small"><Icon name="check" size={14} stroke={2.4} /> We visit {pinState.area}</span>}
                    {pinState && !pinState.checking && !pinState.serviceable && (
                      <span className="field-error">Not in our area yet — <a className="link-u" href={whatsappLink(site.whatsapp, `Hi! Can you visit pincode ${f.pincode}?`)} target="_blank" rel="noreferrer">ask on WhatsApp</a></span>
                    )}
                    {!pinState && <Err k="pincode" />}
                  </label>
                  <label className="field">City<input value={site.city} disabled /></label>
                  <label className="field span-2">Address<textarea rows={2} value={f.address} onChange={(e) => set('address', e.target.value)} aria-invalid={!!errors.address} placeholder="House / flat no., building, street, area" autoComplete="street-address" /><Err k="address" /></label>
                  <label className="field span-2"><span className="field-label">Landmark <span className="muted">(optional)</span></span><input value={f.landmark} onChange={(e) => set('landmark', e.target.value)} placeholder="Near …" /></label>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2>Your details</h2>
                <div className="form-grid">
                  <label className="field">Full name<input value={f.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errors.name} autoComplete="name" /><Err k="name" /></label>
                  <label className="field">Mobile number<input inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} aria-invalid={!!errors.phone} autoComplete="tel-national" /><Err k="phone" /></label>
                  <label className="field span-2"><span className="field-label">Email <span className="muted">(optional)</span></span><input type="email" value={f.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errors.email} autoComplete="email" /><Err k="email" /></label>
                  <label className="field span-2"><span className="field-label">Notes for the tailor <span className="muted">(optional)</span></span><textarea rows={3} value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Occasion, deadline, gate code, anything that helps…" /></label>
                </div>

                <div className="review">
                  <h3>Review</h3>
                  <dl>
                    <dt>Stitching</dt><dd>{f.quantity} × {f.garment} <span className="muted">({f.forWhom})</span></dd>
                    <dt>Fabric</dt><dd>{f.fabric === 'have' ? 'I have it — pick up at visit' : 'Need fabric — bring swatches'}</dd>
                    <dt>Design</dt><dd>{f.design === 'have' ? `My design${files.length ? ` · ${files.length} photo${files.length > 1 ? 's' : ''}` : ''}` : 'Help me design'}</dd>
                    <dt>Visit</dt><dd>{f.date && new Date(`${f.date}T00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · {f.timeSlot}</dd>
                    <dt>Address</dt><dd>{f.address}{f.landmark ? `, ${f.landmark}` : ''}, {pinState?.area || ''} {f.pincode}</dd>
                  </dl>
                  <p className="muted small">No payment now. You'll get a quote after the visit.</p>
                </div>
              </>
            )}
          </div>

          <div className="book-actions">
            {step > 0 ? <button type="button" className="btn btn-ghost" onClick={back}><Icon name="arrowLeft" size={16} /> Back</button> : <span />}
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={next}>Continue <Icon name="arrowRight" size={16} /></button>
            ) : (
              <button type="button" className="btn btn-primary btn-lg" onClick={submit} disabled={busy}>{busy ? 'Booking…' : 'Confirm booking'} <Icon name="check" size={16} /></button>
            )}
          </div>
        </div>

        <aside className="book-side">
          <div className="book-side-card">
            <h3>What happens next</h3>
            <ol>
              <li><strong>We call to confirm</strong> your slot.</li>
              <li><strong>A tailor visits</strong>, measures you and picks up the fabric.</li>
              <li><strong>Track progress</strong> with your booking ID.</li>
              <li><strong>Delivered</strong> to your door, ready to wear.</li>
            </ol>
          </div>
          <a className="book-side-wa" href={whatsappLink(site.whatsapp, 'Hi! I have a question before booking a tailor.')} target="_blank" rel="noreferrer">
            <WhatsAppIcon size={22} />
            <span><strong>Questions first?</strong><span>Chat on WhatsApp</span></span>
          </a>
        </aside>
      </div>
    </div>
  );
}
