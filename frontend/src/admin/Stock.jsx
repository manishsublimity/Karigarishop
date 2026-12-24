import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { PageHead, Card, Tabs, SearchBox, useDebounced, Stat, Empty, HelpBox } from './kit';

/** One size's stock — type a number, it saves when you leave the box (or press Enter). */
function SizeCell({ product, s, onSaved }) {
  const [v, setV] = useState(s.stock);
  const [state, setState] = useState('');
  useEffect(() => setV(s.stock), [s.stock]);
  const commit = async () => {
    const n = Math.max(0, parseInt(v, 10) || 0);
    if (n === s.stock) return setV(s.stock);
    setState('saving');
    try {
      const sizes = product.sizes.map((x) => (x.size === s.size ? { size: x.size, stock: n } : { size: x.size, stock: x.stock }));
      const { data } = await api.patch(`/admin/stock/${product._id}`, { sizes });
      onSaved(data);
      setState('ok');
      setTimeout(() => setState(''), 1200);
    } catch (e) { toast.error(errMsg(e)); setV(s.stock); setState(''); }
    return undefined;
  };
  return (
    <label style={{ display: 'grid', gap: 3, justifyItems: 'center', minWidth: 54 }}>
      <span className="muted small" style={{ fontWeight: 700 }}>{s.size}</span>
      <input
        className="fi"
        type="number"
        min="0"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        style={{ width: 58, height: 32, textAlign: 'center', fontWeight: 700, padding: 0, borderColor: state === 'ok' ? 'var(--a-green)' : s.stock === 0 ? 'var(--a-red)' : undefined, background: s.stock === 0 ? 'var(--a-red-tint)' : undefined }}
        aria-label={`${product.name} size ${s.size} stock`}
      />
    </label>
  );
}

export default function Stock() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || 'all';
  const [keyword, setKeyword] = useState('');
  const q = useDebounced(keyword);
  const [rows, setRows] = useState(null);
  const [all, setAll] = useState(null);
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    setRows(null);
    api.get('/admin/stock', { params: { status, keyword: q } }).then((r) => setRows(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [status, q]);
  useEffect(() => {
    api.get('/admin/stock').then((r) => setAll(r.data)).catch(() => {});
    api.get('/admin/counts').then((r) => setOrders(r.data)).catch(() => {});
  }, []);

  const summary = useMemo(() => {
    if (!all) return null;
    return {
      units: all.reduce((a, p) => a + p.totalStock, 0),
      value: all.reduce((a, p) => a + p.totalStock * p.price, 0),
      low: all.filter((p) => p.stockStatus === 'low').length,
      out: all.filter((p) => p.stockStatus === 'out').length,
    };
  }, [all]);

  const onSaved = (p) => {
    const total = p.sizes.reduce((a, s) => a + s.stock, 0);
    const upd = (list) => list?.map((x) => (x._id === p._id ? { ...x, sizes: p.sizes, totalStock: total, stockStatus: total === 0 ? 'out' : total <= x.lowStockThreshold ? 'low' : 'ok' } : x));
    setRows(upd); setAll(upd);
  };

  return (
    <div>
      <PageHead
        title="Inventory"
        sub="Stock for every size of every product. Type a new number in a box — it saves by itself. Orders reduce stock automatically; cancellations and restocked returns add it back."
        actions={<Link to="/admin/products/new" className="ab ab-primary"><Icon name="plus" size={15} /> Add product</Link>}
      />
      <div className="stats">
        <Stat icon="box" tone="green" label="Pieces in stock" value={summary ? summary.units : '…'} sub={summary ? `Worth ${inr(summary.value)} at selling price` : ''} />
        <Stat icon="alert" tone="amber" label="Running low" value={summary ? summary.low : '…'} sub="At or below the alert level" to="/admin/stock?status=low" />
        <Stat icon="close" tone="red" label="Sold out" value={summary ? summary.out : '…'} sub="Customers can't buy these" to="/admin/stock?status=out" />
        <Stat icon="receipt" tone="blue" label="Orders to send" value={orders ? orders.openOrders : '…'} sub={orders ? `${orders.returns} returns in progress` : ''} to="/admin/orders?tab=open" />
      </div>
      <Tabs value={status} onChange={(v) => setParams(v === 'all' ? {} : { status: v })} tabs={[
        { key: 'all', label: 'All products', count: all?.length },
        { key: 'low', label: 'Running low', count: summary?.low },
        { key: 'out', label: 'Sold out', count: summary?.out },
      ]} />
      <div className="toolbar2"><SearchBox value={keyword} onChange={setKeyword} placeholder="Find a product…" /></div>
      {status !== 'all' && <HelpBox tone="amber">Tip: change the alert level for a product in its edit page (“Alert me below”).</HelpBox>}
      <Card pad={false}>
        {!rows ? <Loader /> : rows.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Product</th><th>Stock per size</th><th className="n-r">Total</th><th>Status</th><th /></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p._id} className={p.isActive ? '' : 'off'}>
                    <td>
                      <span className="cell-main">
                        <img className="thumb sq" src={sized(p.image, 100)} alt="" loading="lazy" />
                        <span><strong>{p.name}</strong><span className="muted">{p.category} · {inr(p.price)} · {p.sold} sold</span></span>
                      </span>
                    </td>
                    <td>
                      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                        {p.sizes.length ? p.sizes.map((s) => <SizeCell key={s.size} product={p} s={s} onSaved={onSaved} />) : <span className="muted small">No sizes — add them in Edit</span>}
                      </div>
                    </td>
                    <td className="n-r"><strong style={{ fontSize: 16 }}>{p.totalStock}</strong><div className="muted small">alert at {p.lowStockThreshold}</div></td>
                    <td><span className={`badge ${p.stockStatus === 'out' ? 'red' : p.stockStatus === 'low' ? 'amber' : 'green'}`}>{p.stockStatus === 'out' ? 'Sold out' : p.stockStatus === 'low' ? 'Low' : 'In stock'}</span></td>
                    <td className="act"><Link className="ab ab-sm" to={`/admin/products/${p._id}/edit`}><Icon name="edit" size={13} /> Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="box" title={status === 'all' ? 'No products yet' : 'Nothing here — well stocked!'} />}
      </Card>
    </div>
  );
}
