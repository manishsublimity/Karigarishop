import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Stat, HelpBox, Tabs, Badge } from './kit';
import { ROLE_LABEL } from './AdminLayout';
import { BookingDrawer, STAFF_STAGES, fmtDate, stageClass, progressOf, isOverdue } from './bookingShared';

const TABS = [
  { key: 'open', label: 'To do' },
  { key: 'Delivered', label: 'Delivered' },
  { key: '', label: 'All' },
];

/** The tailor / designer panel: their own jobs, what's due, and quick status updates. */
export default function MyWork() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [tab, setTab] = useState('open');
  const [jobs, setJobs] = useState(null);
  const [consults, setConsults] = useState([]);
  const [open, setOpen] = useState(null);

  const load = useCallback(() => {
    api.get('/staff/summary').then((r) => setSummary(r.data)).catch((e) => toast.error(errMsg(e)));
    api.get('/staff/bookings', { params: { status: tab || undefined } }).then((r) => setJobs(r.data)).catch(() => setJobs([]));
    api.get('/staff/consultations').then((r) => setConsults(r.data.filter((c) => !['Done', 'Closed'].includes(c.status)))).catch(() => {});
  }, [tab]);

  useEffect(() => {
    setJobs(null);
    load();
  }, [load]);

  // one-tap "move to next stage"
  const advance = async (b, e) => {
    e.stopPropagation();
    const next = STAFF_STAGES[STAFF_STAGES.indexOf(b.status) + 1];
    if (!next) return;
    try {
      await api.patch(`/staff/bookings/${b._id}`, { status: next });
      toast.success(`${b.code} → ${next}`);
      load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const c = summary?.counts || {};
  const inStages = ['Assigned', 'Measurement & pickup', 'In stitching', 'Trial & quality check', 'Packed', 'Out for delivery'];

  return (
    <div>
      <PageHead
        title={`My tasks — ${user?.name?.split(' ')[0] || ''}`}
        sub={`Only the tailoring jobs and consultations you are on, as ${ROLE_LABEL[user?.role] || user?.role}. Tap a job to see the address and measurements, then move it to the next stage when your part is done.`}
      />
      {['admin', 'manager'].includes(user?.role) && <HelpBox>This page shows jobs where <strong>you</strong> are on the team. To see and assign every booking, open <strong>Tailoring service → Bookings</strong>.</HelpBox>}

      {!summary ? (
        <Loader />
      ) : (
        <>
          <div className="stats">
            <Stat icon="scissors" tone="accent" label="My open jobs" value={summary.open} />
            <Stat icon="clock" tone="blue" label="Due this week" value={summary.dueThisWeek} />
            <Stat icon="alert" tone="red" label="Overdue" value={summary.overdue} alert={summary.overdue > 0} />
            <Stat icon="check" tone="green" label="Delivered this month" value={summary.deliveredThisMonth} />
          </div>

          <div className="panel pipeline">
            <div className="panel-head"><h3>Where my work is</h3></div>
            <div className="pipeline-row">
              {inStages.map((s) => (
                <div key={s} className={`pipe ${c[s] ? 'has' : ''}`}><strong>{c[s] || 0}</strong><span>{s}</span></div>
              ))}
            </div>
          </div>

          {summary.upcomingVisits.length > 0 && (
            <div className="panel">
              <div className="panel-head"><h3>Upcoming home visits</h3></div>
              <ul className="rank-list">
                {summary.upcomingVisits.map((v) => (
                  <li key={v._id} className="clickable" onClick={() => setOpen(v._id)}>
                    <span className="rank"><Icon name="calendar" size={13} /></span>
                    <span className="grow"><strong>{fmtDate(v.date)} · {v.timeSlot}</strong><span className="muted small">{v.name} · {v.area} · {v.garment}</span></span>
                    <span className={`status ${stageClass(v.status)}`}>{v.status}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <div style={{ height: 16 }} />
      <Tabs value={tab} onChange={setTab} tabs={TABS} />

      {!jobs ? (
        <Loader />
      ) : !jobs.length ? (
        <div className="panel center muted pad-lg">Nothing here right now.</div>
      ) : (
        <div className="job-grid">
          {jobs.map((b) => {
            const next = STAFF_STAGES[STAFF_STAGES.indexOf(b.status) + 1];
            return (
              <article key={b._id} className="panel job" onClick={() => setOpen(b._id)}>
                <div className="appt-top">
                  <strong>{b.code}</strong>
                  <span className={`status ${stageClass(b.status)}`}>{b.status}</span>
                </div>
                <h3>{b.quantity} × {b.garment}</h3>
                {b.myRoles?.length > 0 && <div className="row" style={{ gap: 4 }}>{b.myRoles.map((r2) => <Badge key={r2} tone="accent" plain>Your part: {r2}</Badge>)}</div>}
                <ul className="appt-meta">
                  <li><Icon name="user" size={15} /> {b.name} · {b.phone}</li>
                  <li><Icon name="pin" size={15} /> {b.area} · {b.pincode}</li>
                  <li><Icon name="calendar" size={15} /> Visit {fmtDate(b.date)} · {b.timeSlot}</li>
                  <li className={isOverdue(b) ? 'danger' : ''}><Icon name="clock" size={15} /> Ready by {fmtDate(b.estimatedCompletion)}{isOverdue(b) && ' · overdue'}</li>
                </ul>
                <div className="track-bar sm"><span style={{ width: `${progressOf(b.status)}%` }} /></div>
                {next && !['Delivered', 'Cancelled'].includes(b.status) && (
                  <button className="btn btn-dark btn-sm" onClick={(e) => advance(b, e)}>Mark “{next}” <Icon name="arrowRight" size={14} /></button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {consults.length > 0 && (
        <>
          <h2 className="h3">My consultations</h2>
          <div className="job-grid">
            {consults.map((x) => (
              <article key={x._id} className="panel job">
                <div className="appt-top"><strong>{x.code}</strong><span className="status status-pending">{x.status}</span></div>
                <h3>{x.topic}</h3>
                <ul className="appt-meta">
                  <li><Icon name="user" size={15} /> {x.name} · <a className="link-u" href={`tel:+91${x.phone}`}>{x.phone}</a></li>
                  <li><Icon name="phone" size={15} /> {x.mode}{x.preferredDate ? ` · ${fmtDate(x.preferredDate)}` : ''}{x.timeSlot ? ` · ${x.timeSlot}` : ''}</li>
                </ul>
                <p className="appt-notes">{x.message}</p>
              </article>
            ))}
          </div>
        </>
      )}

      <BookingDrawer id={open} mode="staff" onClose={() => setOpen(null)} onSaved={() => load()} />
    </div>
  );
}
