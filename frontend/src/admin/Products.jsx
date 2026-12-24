import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg, inr } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { sized } from '../lib/media';
import { PageHead, Card, Tabs, SearchBox, useDebounced, useSelection, Check, Pager, Empty, Toggle, Dialog, Field, plural } from './kit';

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'active', label: 'Visible' },
  { key: 'hidden', label: 'Hidden' },
  { key: 'low', label: 'Low stock' },
  { key: 'out', label: 'Sold out' },
];
const LABELS = [
  { key: 'isNewArrival', label: 'New', on: 'new', off: 'unnew' },
  { key: 'isFeatured', label: 'Popular', on: 'popular', off: 'unpopular' },
  { key: 'isViral', label: 'Viral', on: 'viral', off: 'unviral' },
];

function StockCell({ p }) {
  const total = p.totalStock ?? p.sizes.reduce((a, s) => a + s.stock, 0);
  const tone = total === 0 ? 'red' : total <= p.lowStockThreshold ? 'amber' : 'green';
  return (
    <div>
      <span className={`badge ${tone}`}>{total === 0 ? 'Sold out' : `${total} in stock`}</span>
      <div className="muted small" style={{ marginTop: 4, maxWidth: 200 }}>
        {p.sizes.map((s) => <span key={s.size} style={{ marginRight: 8, color: s.stock ? undefined : 'var(--a-red)' }}>{s.size}: {s.stock}</span>)}
      </div>
    </div>
  );
}

export default function Products() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState({ categories: [], categoryTree: [] });
  const [keyword, setKeyword] = useState(params.get('q') || '');
  const q = useDebounced(keyword);
  const [move, setMove] = useState(null); // bulk "move to category" dialog
  const status = params.get('status') || '';
  const category = params.get('category') || '';
  const tag = params.get('tag') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page') || 1);
  const selection = useSelection(data?.products);

  const setParam = (k, v) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); return n; }, { replace: true });

  const load = () => api.get('/admin/products', { params: { page, keyword: q, status, category, tag, sort, limit: 25 } }).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); selection.clear(); }, [page, q, status, category, tag, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.get('/products/meta').then((r) => setMeta(r.data)).catch(() => {}); }, []);

  const bulk = async (action, extra = {}) => {
    const ids = selection.list();
    if (action === 'delete' && !window.confirm(`Delete ${plural(ids.length, 'product')}? Their photos are deleted too. This can't be undone.`)) return;
    try {
      const { data: r } = await api.post('/admin/products/bulk', { ids, action, ...extra });
      toast.success(r.message);
      selection.clear();
      setMove(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const patch = async (p, fields) => {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v)));
    setData((d) => ({ ...d, products: d.products.map((x) => (x._id === p._id ? { ...x, ...fields } : x)) }));
    try { await api.put(`/products/${p._id}`, fd); } catch (e) { toast.error(errMsg(e)); load(); }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? Its photos are deleted too.`)) return;
    try { await api.delete(`/products/${p._id}`); toast.success('Product deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div>
      <PageHead
        title="Products"
        tag={data?.total}
        sub="Everything in your shop. Tick boxes to change many products at once — show / hide, labels, category or delete."
        actions={<>
          <Link to="/admin/categories" className="ab"><Icon name="layers" size={15} /> Categories</Link>
          <Link to="/admin/products/new" className="ab ab-primary"><Icon name="plus" size={15} /> Add product</Link>
        </>}
      />

      <Tabs value={status} onChange={(v) => setParam('status', v)} tabs={STATUS_TABS} />
      <div className="toolbar2">
        <SearchBox value={keyword} onChange={(v) => { setKeyword(v); setParam('page', ''); }} placeholder="Search name, SKU or type…" />
        <select className="fi" style={{ width: 'auto' }} value={category} onChange={(e) => setParam('category', e.target.value)} aria-label="Category">
          <option value="">All categories</option>
          {meta.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="fi" style={{ width: 'auto' }} value={tag} onChange={(e) => setParam('tag', e.target.value)} aria-label="Label">
          <option value="">Any label</option>
          <option value="new">New arrivals</option>
          <option value="popular">Most popular</option>
          <option value="viral">Viral</option>
        </select>
        <select className="fi" style={{ width: 'auto' }} value={sort} onChange={(e) => setParam('sort', e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
          <option value="price_asc">Price low–high</option>
          <option value="price_desc">Price high–low</option>
          <option value="sold">Best selling</option>
        </select>
      </div>

      {selection.count > 0 && (
        <div className="bulkbar" role="toolbar" aria-label="Bulk actions">
          <strong>{plural(selection.count, 'product')} selected</strong>
          <button className="ab" onClick={() => bulk('show')}><Icon name="eye" size={14} /> Show</button>
          <button className="ab" onClick={() => bulk('hide')}>Hide</button>
          <select defaultValue="" onChange={(e) => { if (e.target.value) bulk(e.target.value); e.target.value = ''; }} aria-label="Labels">
            <option value="">Labels…</option>
            <option value="new">Mark as New arrival</option>
            <option value="unnew">Remove New arrival</option>
            <option value="popular">Mark as Most popular</option>
            <option value="unpopular">Remove Most popular</option>
            <option value="viral">Mark as Viral</option>
            <option value="unviral">Remove Viral</option>
          </select>
          <button className="ab" onClick={() => setMove({ category: meta.categories[0] || '', subCategory: '' })}><Icon name="layers" size={14} /> Move to category</button>
          <button className="ab ab-danger" onClick={() => bulk('delete')}><Icon name="trash" size={14} /> Delete</button>
          <button className="ab ab-ghost" style={{ marginLeft: 'auto', background: 'transparent', border: 0 }} onClick={selection.clear}>Clear</button>
        </div>
      )}

      <Card pad={false}>
        {!data ? <Loader /> : data.products.length ? (
          <div className="tw">
            <table className="t">
              <thead>
                <tr>
                  <th className="w-chk"><Check checked={selection.all} indeterminate={selection.some} onChange={selection.toggleAll} label="Select all" /></th>
                  <th>Product</th>
                  <th className="n-r">Price</th>
                  <th>Stock by size</th>
                  <th>Labels</th>
                  <th>Visible</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p._id} className={`${selection.has(p._id) ? 'sel' : ''} ${p.isActive ? '' : 'off'}`}>
                    <td className="w-chk"><Check checked={selection.has(p._id)} onChange={() => selection.toggle(p._id)} label={`Select ${p.name}`} /></td>
                    <td>
                      <Link to={`/admin/products/${p._id}/edit`} className="cell-main" style={{ color: 'inherit', textDecoration: 'none' }}>
                        <img className="thumb" src={sized(p.images[0]?.url, 140)} alt="" loading="lazy" />
                        <span>
                          <strong>{p.name}</strong>
                          <span className="muted">{p.category}{p.subCategory ? ` › ${p.subCategory}` : ''}{p.sku ? ` · SKU ${p.sku}` : ''}</span>
                          {p.reviewCount > 0 && <span className="muted small"> · ★ {p.rating} ({p.reviewCount})</span>}
                        </span>
                      </Link>
                    </td>
                    <td className="n-r">
                      <strong>{inr(p.price)}</strong>
                      {p.mrp > p.price && <div className="muted small"><s>{inr(p.mrp)}</s> · {Math.round((1 - p.price / p.mrp) * 100)}% off</div>}
                      <div className="muted small">{p.sold} sold</div>
                    </td>
                    <td><StockCell p={p} /></td>
                    <td>
                      <div className="chips2">
                        {LABELS.map((l) => (
                          <button key={l.key} type="button" className={`chip2 ${p[l.key] ? 'on' : ''}`} style={{ height: 26, fontSize: 11.5 }} onClick={() => patch(p, { [l.key]: !p[l.key] })} title={`${p[l.key] ? 'Remove' : 'Add'} "${l.label}"`}>{l.label}</button>
                        ))}
                      </div>
                    </td>
                    <td><Toggle checked={p.isActive} onChange={(v) => patch(p, { isActive: v })} /></td>
                    <td className="act">
                      <button className="ab ab-sm" onClick={() => navigate(`/admin/products/${p._id}/edit`)}><Icon name="edit" size={14} /> Edit</button>
                      <a className="ab ab-sm ab-icon ab-ghost" href={`/product/${p.slug}`} target="_blank" rel="noreferrer" title="View in shop" aria-label="View in shop"><Icon name="external" size={14} /></a>
                      <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(p)} title="Delete" aria-label={`Delete ${p.name}`}><Icon name="trash" size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon="grid" title="No products found" text={q || status || category ? 'Try clearing the search or filters.' : 'Add your first product to start selling.'} action={<Link to="/admin/products/new" className="ab ab-primary"><Icon name="plus" size={15} /> Add product</Link>} />
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} label="products" onChange={(n) => setParam('page', String(n))} />}
      </Card>

      <Dialog
        open={Boolean(move)}
        onClose={() => setMove(null)}
        title={`Move ${plural(selection.count, 'product')}`}
        onSubmit={() => bulk('category', move)}
        footer={<><button type="button" className="ab" onClick={() => setMove(null)}>Cancel</button><button className="ab ab-primary">Move</button></>}
      >
        {move && (
          <>
            <Field label="Category">
              <select className="fi" value={move.category} onChange={(e) => setMove({ category: e.target.value, subCategory: '' })}>
                {meta.categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Sub-category" optional help="Pick a sub-category or leave empty.">
              <select className="fi" value={move.subCategory} onChange={(e) => setMove({ ...move, subCategory: e.target.value })}>
                <option value="">—</option>
                {(meta.categoryTree.find((t) => t.name === move.category)?.subCategories || []).map((s) => <option key={s}>{s}</option>)}
              </select>
            </Field>
          </>
        )}
      </Dialog>
    </div>
  );
}
