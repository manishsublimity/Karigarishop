import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, HelpBox, Tabs, SearchBox, Empty, Dialog, Field, HexInput } from './kit';

// Colours and fabrics offered in the product form. Each page shows how many products / pieces use each option.
function useOptions() {
  const [colors, setColors] = useState(null);
  const [fabrics, setFabrics] = useState(null);
  const [usage, setUsage] = useState({ colors: {}, fabrics: {} });
  const load = () => {
    api.get('/admin/settings').then((r) => { setColors(r.data.colors || []); setFabrics(r.data.fabrics || []); }).catch((e) => toast.error(errMsg(e)));
    api.get('/admin/options/usage').then((r) => setUsage(r.data)).catch(() => {});
  };
  useEffect(load, []);
  const save = async (body, msg = 'Saved') => {
    try { const { data } = await api.put('/admin/settings', body); setColors(data.colors); setFabrics(data.fabrics); toast.success(msg); return true; } catch (e) { toast.error(errMsg(e)); return false; }
  };
  return { colors, fabrics, usage, save };
}

const isHex = (h) => /^#[0-9a-f]{6}$/i.test(h || '');
const SPLIT = /linear-gradient\(135deg,\s*(#[0-9a-f]{6})[^,]*,\s*(#[0-9a-f]{6})/i;

/* ------------------------------ Colours ------------------------------ */
export function Colours() {
  const { colors, usage, save } = useOptions();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null); // { i, name, a, b, two }
  if (!colors) return <Loader />;
  const use = (n) => usage.colors[n] || { products: 0, units: 0 };
  const shown = colors.map((c, i) => ({ ...c, i })).filter((c) => (tab === 'used' ? use(c.name).products : tab === 'unused' ? !use(c.name).products : true) && (!q || c.name.toLowerCase().includes(q.toLowerCase())));

  const open = (c) => {
    const m = SPLIT.exec(c?.hex || '');
    setEdit(c ? { i: c.i, name: c.name, a: m ? m[1] : isHex(c.hex) ? c.hex : '#888888', b: m ? m[2] : '#ffffff', two: Boolean(m) } : { i: -1, name: '', a: '#888888', b: '#ffffff', two: false });
  };
  const commit = async () => {
    const name = edit.name.trim();
    if (!name) return toast.error('Give the colour a name');
    const hex = edit.two ? `linear-gradient(135deg,${edit.a} 50%,${edit.b} 50%)` : edit.a;
    const list = edit.i < 0 ? [...colors, { name, hex }] : colors.map((c, j) => (j === edit.i ? { name, hex } : c));
    if (await save({ colors: list }, edit.i < 0 ? `“${name}” added` : 'Colour saved')) setEdit(null);
    return undefined;
  };
  const remove = async (c) => {
    const u = use(c.name).products;
    if (!window.confirm(u ? `${u} product${u > 1 ? 's use' : ' uses'} “${c.name}”. Remove it from the list anyway? (Those products keep their colour.)` : `Remove “${c.name}”?`)) return;
    await save({ colors: colors.filter((_, j) => j !== c.i) }, 'Colour removed');
  };

  return (
    <div>
      <PageHead title="Colours" tag={colors.length} sub="The colours you can pick when adding a product. Each has a swatch — two-tone and prints use a split swatch." actions={<button className="ab ab-primary" onClick={() => open(null)}><Icon name="plus" size={15} /> Add colour</button>} />
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'all', label: 'All', count: colors.length },
        { key: 'used', label: 'In use', count: colors.filter((c) => use(c.name).products).length },
        { key: 'unused', label: 'Not used yet', count: colors.filter((c) => !use(c.name).products).length },
      ]} />
      <div className="toolbar2"><SearchBox value={q} onChange={setQ} placeholder="Find a colour…" /></div>
      <Card pad={false}>
        {shown.length ? (
          <div className="opt-cards">
            {shown.map((c) => (
              <div key={c.name + c.i} className="opt-card">
                <span className="opt-sw" style={{ background: c.hex }} />
                <span className="grow"><strong>{c.name}</strong><span className="muted small">{use(c.name).products ? `${use(c.name).products} products · ${use(c.name).units} pcs` : 'Not used yet'}</span></span>
                {use(c.name).products > 0 && <Link className="ab ab-sm ab-icon ab-ghost" to={`/admin/products?q=${encodeURIComponent(c.name)}`} title="See products" aria-label={`Products in ${c.name}`}><Icon name="grid" size={14} /></Link>}
                <button className="ab ab-sm ab-icon ab-ghost" onClick={() => open(c)} aria-label={`Edit ${c.name}`}><Icon name="edit" size={14} /></button>
                <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(c)} aria-label={`Remove ${c.name}`}><Icon name="trash" size={14} /></button>
              </div>
            ))}
          </div>
        ) : <Empty icon="palette" title="No colours here" />}
      </Card>
      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} title={edit?.i >= 0 ? `Edit “${colors[edit.i]?.name}”` : 'Add a colour'} onSubmit={commit}
        footer={<><button type="button" className="ab" onClick={() => setEdit(null)}>Cancel</button><button className="ab ab-primary">Save</button></>}>
        {edit && (
          <>
            <div className="row" style={{ gap: 14, alignItems: 'center' }}>
              <span className="opt-sw lg" style={{ background: edit.two ? `linear-gradient(135deg,${edit.a} 50%,${edit.b} 50%)` : edit.a }} />
              <Field label="Name" className="grow"><input className="fi" autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Bottle green" /></Field>
            </div>
            <div className="row">
              <div className="fld"><span className="fld-label">Main colour</span><HexInput value={edit.a} onChange={(v) => setEdit({ ...edit, a: v })} /></div>
              <label className="row" style={{ gap: 6, cursor: 'pointer' }}><input type="checkbox" className="chk" checked={edit.two} onChange={(e) => setEdit({ ...edit, two: e.target.checked })} /> Two-tone / print</label>
              {edit.two && <div className="fld"><span className="fld-label">Second colour</span><HexInput value={edit.b} onChange={(v) => setEdit({ ...edit, b: v })} label="Second colour" /></div>}
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}

/* ------------------------------ Fabrics ------------------------------ */
export function Fabrics() {
  const { fabrics, usage, save } = useOptions();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('all');
  const [edit, setEdit] = useState(null); // { i, name }
  if (!fabrics) return <Loader />;
  const use = (n) => usage.fabrics[n] || { products: 0, units: 0, active: 0 };
  const rows = fabrics.map((name, i) => ({ name, i, ...use(name) }))
    .filter((f) => (tab === 'used' ? f.products : tab === 'unused' ? !f.products : true) && (!q || f.name.toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => b.units - a.units || a.name.localeCompare(b.name));
  const max = Math.max(1, ...rows.map((r) => r.units));
  const commit = async () => {
    const name = edit.name.trim();
    if (!name) return toast.error('Give the fabric a name');
    const list = edit.i < 0 ? [...fabrics, name] : fabrics.map((f, j) => (j === edit.i ? name : f));
    if (await save({ fabrics: list }, edit.i < 0 ? `“${name}” added` : 'Fabric saved')) setEdit(null);
    return undefined;
  };
  const remove = async (f) => {
    if (!window.confirm(f.products ? `${f.products} products use “${f.name}”. Remove it from the list anyway? (Those products keep it.)` : `Remove “${f.name}”?`)) return;
    await save({ fabrics: fabrics.filter((_, j) => j !== f.i) }, 'Fabric removed');
  };

  return (
    <div>
      <PageHead title="Fabrics" tag={fabrics.length} sub="The fabrics you can pick when adding a product, with how many products and pieces in stock use each one." actions={<button className="ab ab-primary" onClick={() => setEdit({ i: -1, name: '' })}><Icon name="plus" size={15} /> Add fabric</button>} />
      <HelpBox>“Pieces in stock” is the ready-to-wear stock of products made in that fabric. Renaming here doesn't rename it on products that already use it.</HelpBox>
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: 'all', label: 'All', count: fabrics.length },
        { key: 'used', label: 'In use', count: fabrics.filter((f) => use(f).products).length },
        { key: 'unused', label: 'Not used yet', count: fabrics.filter((f) => !use(f).products).length },
      ]} />
      <div className="toolbar2"><SearchBox value={q} onChange={setQ} placeholder="Find a fabric…" /></div>
      <Card pad={false}>
        {rows.length ? (
          <div className="tw">
            <table className="t">
              <thead><tr><th>Fabric</th><th className="n-r">Products</th><th>Pieces in stock</th><th /></tr></thead>
              <tbody>
                {rows.map((f) => (
                  <tr key={f.name + f.i}>
                    <td><strong style={{ fontWeight: 600 }}>{f.name}</strong>{!f.products && <span className="muted small"> · not used yet</span>}</td>
                    <td className="n-r">{f.products ? <Link className="alink" to={`/admin/products?q=${encodeURIComponent(f.name)}`}>{f.products}</Link> : 0}</td>
                    <td style={{ minWidth: 200 }}>
                      <div className="bar-row" style={{ gridTemplateColumns: '1fr 54px' }}>
                        <span className="bar-track"><span style={{ width: `${(f.units / max) * 100}%`, background: f.units ? '#13795b' : 'transparent' }} /></span>
                        <b>{f.units}</b>
                      </div>
                    </td>
                    <td className="act">
                      <button className="ab ab-sm" onClick={() => setEdit({ i: f.i, name: f.name })}><Icon name="edit" size={13} /> Rename</button>
                      <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(f)} aria-label={`Remove ${f.name}`}><Icon name="trash" size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="list" title="No fabrics here" />}
      </Card>
      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} title={edit?.i >= 0 ? 'Rename fabric' : 'Add a fabric'} onSubmit={commit}
        footer={<><button type="button" className="ab" onClick={() => setEdit(null)}>Cancel</button><button className="ab ab-primary">Save</button></>}>
        {edit && <Field label="Fabric name"><input className="fi" autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Banarasi silk" /></Field>}
      </Dialog>
    </div>
  );
}

export default Colours;
