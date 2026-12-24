import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { PageHead, Card, Tabs, Badge, Stars, Empty, HelpBox, Dialog, Field, ago } from './kit';

export default function Reviews() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'Pending';
  const [data, setData] = useState(null);
  const [reply, setReply] = useState(null);

  const load = () => api.get('/admin/reviews', { params: { status: status === 'all' ? '' : status } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { setData(null); load(); }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const update = async (r, body, msg) => {
    try { await api.patch(`/admin/reviews/${r._id}`, body); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (r) => {
    if (!window.confirm('Delete this review for good?')) return;
    try { await api.delete(`/admin/reviews/${r._id}`); toast.success('Review deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const c = data?.counts || {};

  return (
    <div>
      <PageHead title="Product reviews" sub="Reviews customers write on product pages. New reviews wait here until you approve them — then they show on the product with its star rating." />
      <HelpBox>A <strong>Verified buyer</strong> badge means the customer received this product in a delivered order. You can reply publicly — your reply shows under the review.</HelpBox>
      <Tabs value={status} onChange={(v) => setParams({ status: v })} tabs={[
        { key: 'Pending', label: 'Waiting for approval', count: c.Pending || 0 },
        { key: 'Approved', label: 'Live', count: c.Approved || 0 },
        { key: 'Hidden', label: 'Hidden', count: c.Hidden || 0 },
        { key: 'all', label: 'All' },
      ]} />
      <Card pad={false}>
        {!data ? <Loader /> : data.reviews.length ? data.reviews.map((r) => (
          <div key={r._id} className="li" style={{ alignItems: 'flex-start', padding: '14px 18px' }}>
            <img className="thumb" src={sized(r.product?.images?.[0]?.url, 100)} alt="" />
            <div className="grow">
              <div className="row" style={{ gap: 8 }}>
                <Stars value={r.rating} />
                <strong style={{ display: 'inline' }}>{r.title || `${r.rating}-star review`}</strong>
                <Badge>{r.status === 'Approved' ? 'Active' : r.status}</Badge>
                {r.verified && <Badge tone="green">Verified buyer</Badge>}
              </div>
              {r.text && <p style={{ marginTop: 6, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{r.text}</p>}
              <p className="muted small" style={{ marginTop: 6 }}>
                {r.user?.name || r.name} · {ago(r.createdAt)} · on {r.product ? <Link className="alink" to={`/admin/products/${r.product._id}/edit`}>{r.product.name}</Link> : 'a deleted product'}
              </p>
              {r.reply && <p style={{ marginTop: 8, padding: '8px 10px', background: 'var(--a-line-2)', borderRadius: 8, fontSize: 13 }}><strong>Your reply:</strong> {r.reply}</p>}
            </div>
            <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
              {r.status !== 'Approved' && <button className="ab ab-sm ab-primary" onClick={() => update(r, { status: 'Approved' }, 'Review is live')}><Icon name="check" size={13} /> Approve</button>}
              {r.status !== 'Hidden' && <button className="ab ab-sm" onClick={() => update(r, { status: 'Hidden' }, 'Review hidden')}>Hide</button>}
              <button className="ab ab-sm" onClick={() => setReply({ r, text: r.reply || '' })}>Reply</button>
              <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(r)} aria-label="Delete review"><Icon name="trash" size={14} /></button>
            </div>
          </div>
        )) : <Empty icon="star" title={status === 'Pending' ? 'All caught up' : 'No reviews here'} text={status === 'Pending' ? 'New reviews from customers appear here.' : undefined} />}
      </Card>
      <Dialog open={Boolean(reply)} onClose={() => setReply(null)} title="Reply to this review" onSubmit={() => { update(reply.r, { reply: reply.text }, 'Reply saved'); setReply(null); }}
        footer={<><button type="button" className="ab" onClick={() => setReply(null)}>Cancel</button><button className="ab ab-primary">Save reply</button></>}>
        {reply && <Field label="Public reply" help="Shown under the review on the product page. Leave empty to remove."><textarea className="fi" rows={4} autoFocus value={reply.text} onChange={(e) => setReply({ ...reply, text: e.target.value })} placeholder="Thank you so much for the kind words!" /></Field>}
      </Dialog>
    </div>
  );
}
