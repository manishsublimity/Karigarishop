import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';

const STATUSES = ['New', 'Confirmed', 'Completed', 'Cancelled'];
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export default function Appointments() {
  const [status, setStatus] = useState('');
  const [list, setList] = useState(null);

  useEffect(() => {
    setList(null);
    api.get('/admin/appointments', { params: { status } }).then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [status]);

  const update = async (a, next) => {
    try {
      const { data } = await api.put(`/admin/appointments/${a._id}`, { status: next });
      setList((l) => l.map((x) => (x._id === data._id ? data : x)));
      toast.success(`Marked ${next}`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <div>
      <div className="admin-head">
        <div>
          <h1>Appointments</h1>
          <p className="muted">Bespoke consultation requests from the website.</p>
        </div>
      </div>
      <div className="toolbar">
        <div className="seg">
          {['', ...STATUSES].map((s) => (
            <button key={s || 'all'} className={status === s ? 'active' : ''} onClick={() => setStatus(s)}>{s || 'All'}</button>
          ))}
        </div>
      </div>

      {!list ? (
        <Loader />
      ) : !list.length ? (
        <div className="panel center muted pad-lg">No appointments here yet.</div>
      ) : (
        <div className="appt-grid">
          {list.map((a) => (
            <article key={a._id} className="panel appt">
              <div className="appt-top">
                <span className={`status appt-${a.status.toLowerCase()}`}>{a.status}</span>
                <span className="muted small">Received {new Date(a.createdAt).toLocaleDateString('en-IN')}</span>
              </div>
              <h3>{a.name}</h3>
              <p className="appt-service">{a.service} · {a.mode}</p>
              <ul className="appt-meta">
                <li><Icon name="calendar" size={16} /> {fmt(a.preferredDate)}</li>
                <li><Icon name="phone" size={16} /> <a href={`tel:+91${a.phone}`}>{a.phone}</a></li>
                {a.email && <li><Icon name="mail" size={16} /> <a href={`mailto:${a.email}`}>{a.email}</a></li>}
                {a.city && <li><Icon name="pin" size={16} /> {a.city}</li>}
              </ul>
              {a.notes && <p className="appt-notes">{a.notes}</p>}
              <select value={a.status} onChange={(e) => update(a, e.target.value)} aria-label="Change status">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
