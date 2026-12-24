import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { fmtDate } from './bookingShared';

const STATUSES = ['New', 'Scheduled', 'Done', 'Closed'];

export default function Consultations() {
  const [status, setStatus] = useState('');
  const [list, setList] = useState(null);
  const [team, setTeam] = useState([]);

  useEffect(() => {
    setList(null);
    api.get('/admin/consultations', { params: { status: status || undefined } }).then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [status]);
  useEffect(() => {
    api.get('/admin/team').then((r) => setTeam(r.data.filter((t) => t.active))).catch(() => {});
  }, []);

  const update = async (c, patch) => {
    try {
      const { data } = await api.patch(`/admin/consultations/${c._id}`, patch);
      setList((l) => l.map((x) => (x._id === data._id ? data : x)));
      toast.success('Updated');
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div>
      <div className="admin-head">
        <div>
          <h1>Consultations</h1>
          <p className="muted">"Consult a designer" requests. Assign a designer and keep notes.</p>
        </div>
      </div>
      <div className="toolbar">
        <div className="seg">
          {['', ...STATUSES].map((s) => <button key={s || 'all'} className={status === s ? 'active' : ''} onClick={() => setStatus(s)}>{s || 'All'}</button>)}
        </div>
      </div>
      {!list ? (
        <Loader />
      ) : !list.length ? (
        <div className="panel center muted pad-lg">No consultations here.</div>
      ) : (
        <div className="appt-grid">
          {list.map((c) => (
            <article key={c._id} className="panel appt">
              <div className="appt-top">
                <strong>{c.code}</strong>
                <span className="row gap-sm">
                  <span className="muted small">{new Date(c.createdAt).toLocaleDateString('en-IN')}</span>
                  <button
                    className="icon-btn sm"
                    aria-label={`Delete ${c.code}`}
                    onClick={async () => {
                      if (!window.confirm(`Delete consultation ${c.code}? This cannot be undone.`)) return;
                      try {
                        await api.delete(`/admin/consultations/${c._id}`);
                        setList((l) => l.filter((x) => x._id !== c._id));
                      } catch (err) {
                        toast.error(errMsg(err));
                      }
                    }}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </span>
              </div>
              <h3>{c.name}</h3>
              <p className="appt-service">{c.topic}</p>
              <ul className="appt-meta">
                <li><Icon name="phone" size={16} /> <a href={`tel:+91${c.phone}`}>{c.phone}</a> · <a href={`https://wa.me/91${c.phone}`} target="_blank" rel="noreferrer">WhatsApp</a></li>
                {c.email && <li><Icon name="mail" size={16} /> {c.email}</li>}
                <li><Icon name="calendar" size={16} /> {c.mode}{c.preferredDate ? ` · ${fmtDate(c.preferredDate)}` : ''}{c.timeSlot ? ` · ${c.timeSlot}` : ''}</li>
                {c.budget && <li><Icon name="cash" size={16} /> {c.budget}</li>}
              </ul>
              <p className="appt-notes pre">{c.message}</p>
              {c.images?.length > 0 && (
                <div className="bd-images">{c.images.map((im) => <a key={im.public_id} href={im.url} target="_blank" rel="noreferrer"><img src={im.url} alt="Reference" /></a>)}</div>
              )}
              <div className="form-grid">
                <label className="field">Status
                  <select value={c.status} onChange={(e) => update(c, { status: e.target.value })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                </label>
                <label className="field">Designer
                  <select value={c.assignedTo?._id || ''} onChange={(e) => update(c, { assignedTo: e.target.value || null })}>
                    <option value="">— None —</option>
                    {team.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.role})</option>)}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
