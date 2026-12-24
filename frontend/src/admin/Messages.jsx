import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, Tabs, Badge, Empty, Drawer, HelpBox, ago, fmtDateTime } from './kit';

// Messages sent from the website's "Contact us" form.
export default function Messages() {
  const [tab, setTab] = useState('false');
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);

  const load = () => api.get('/admin/messages', { params: { resolved: tab } }).then((r) => setList(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { setList(null); load(); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = async (m) => {
    try { await api.put(`/admin/messages/${m._id}`, { resolved: !m.resolved }); toast.success(m.resolved ? 'Moved back to open' : 'Marked as done'); setOpen(null); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHead title="Inbox" sub="Messages people send from the “Contact us” page on your website. Reply by email, phone or WhatsApp, then mark it done." />
      <HelpBox>Tailoring requests arrive under <strong>Tailoring service → Bookings</strong>; designer calls under <strong>Consultations</strong>. This inbox is only for the contact form.</HelpBox>
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'false', label: 'Open' }, { key: 'true', label: 'Done' }, { key: '', label: 'All' }]} />
      <Card pad={false}>
        {!list ? <Loader /> : list.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>From</th><th>Topic</th><th>Message</th><th>Received</th><th>Status</th></tr></thead>
              <tbody>
                {list.map((m) => (
                  <tr key={m._id} className="clickable" onClick={() => setOpen(m)}>
                    <td><strong style={{ fontWeight: 600 }}>{m.name}</strong><div className="muted small">{m.email}{m.phone ? ` · ${m.phone}` : ''}</div></td>
                    <td><Badge tone="" plain>{m.topic}</Badge>{m.orderId && <div className="muted small">Order {m.orderId}</div>}</td>
                    <td style={{ maxWidth: 380 }}><span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{m.message}</span></td>
                    <td className="muted">{ago(m.createdAt)}</td>
                    <td><Badge tone={m.resolved ? 'green' : 'amber'}>{m.resolved ? 'Done' : 'Open'}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="inbox" title={tab === 'false' ? 'Inbox zero' : 'No messages'} text="New contact-form messages land here." />}
      </Card>
      <Drawer open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `${open.topic} — ${open.name}` : ''}
        footer={open && <button className="ab ab-primary" onClick={() => toggle(open)}>{open.resolved ? 'Re-open' : <><Icon name="check" size={14} /> Mark as done</>}</button>}>
        {open && (
          <>
            <Card>
              <dl className="facts">
                <dt>From</dt><dd>{open.name}</dd>
                <dt>Email</dt><dd><a className="alink" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.topic}`)}`}>{open.email}</a></dd>
                {open.phone && <><dt>Phone</dt><dd>{open.phone}</dd></>}
                {open.orderId && <><dt>Order</dt><dd>{open.orderId}</dd></>}
                <dt>Received</dt><dd>{fmtDateTime(open.createdAt)}</dd>
              </dl>
            </Card>
            <Card title="Message"><p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{open.message}</p></Card>
            <div className="row">
              <a className="ab" href={`mailto:${open.email}?subject=${encodeURIComponent(`Re: ${open.topic}`)}`}><Icon name="mail" size={14} /> Reply by email</a>
              {open.phone && <a className="ab" href={`tel:+91${open.phone}`}><Icon name="phone" size={14} /> Call</a>}
              {open.phone && <a className="ab" href={`https://wa.me/91${open.phone}`} target="_blank" rel="noreferrer">WhatsApp</a>}
            </div>
          </>
        )}
      </Drawer>
    </div>
  );
}
