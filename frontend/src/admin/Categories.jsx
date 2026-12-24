import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { PageHead, Card, Field, Toggle, Dialog, MediaPicker, Empty, Badge } from './kit';

// new sub-categories stay out of the header menu until you add them (Header & menu → Add, or the switch here)
const blank = (parent = '') => ({ name: '', parent, description: '', image: null, active: true, showInMenu: !parent });

/** Visible / Hidden switch with its state written next to it. */
function VisSwitch({ on, onChange }) {
  return (
    <label className={`vis-switch ${on ? 'on' : ''}`} title={on ? 'Visible in the shop — click to hide' : 'Hidden — click to show'}>
      <Toggle checked={on} onChange={onChange} />
      <span>{on ? 'Visible' : 'Hidden'}</span>
    </label>
  );
}

export default function Categories() {
  const [tree, setTree] = useState(null);
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(null);

  const load = () => api.get('/admin/categories').then((r) => setTree(r.data)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!edit.name.trim()) return toast.error('Give it a name');
    setBusy(true);
    try {
      const body = { name: edit.name, description: edit.description, image: edit.image, active: edit.active, showInMenu: edit.showInMenu, parent: edit.parent || null };
      if (edit._id) await api.put(`/admin/categories/${edit._id}`, body);
      else await api.post('/admin/categories', body);
      toast.success(edit._id ? 'Saved' : `“${edit.name}” added${edit.parent ? ` as a sub-category of ${tree.find((t) => t._id === edit.parent)?.name}` : ''}`);
      if (edit.parent) setOpen((o) => ({ ...o, [edit.parent]: true }));
      setEdit(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
    return undefined;
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete “${c.name}”${c.children?.length ? ` and its ${c.children.length} sub-categories` : ''}?`)) return;
    try { await api.delete(`/admin/categories/${c._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const quick = async (c, fields, msg) => {
    try { await api.put(`/admin/categories/${c._id}`, fields); if (msg) toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const moveTo = async (c, parent) => {
    const to = tree.find((t) => t._id === parent);
    if (!to || !window.confirm(`Move “${c.name}” and its ${c.productCount} products to ${to.name}?`)) return;
    await quick(c, { parent }, `Moved to ${to.name}`);
    setOpen((o) => ({ ...o, [parent]: true }));
  };
  const dropOn = async (list, i) => {
    if (!drag || drag.list !== list.map((x) => x._id).join()) return setDrag(null);
    const ids = list.map((x) => x._id);
    const [m] = ids.splice(drag.i, 1);
    ids.splice(i, 0, m);
    setDrag(null);
    try { await api.put('/admin/categories/reorder', { ids }); load(); } catch (e) { toast.error(errMsg(e)); }
    return undefined;
  };

  const row = (c, list, i, parent) => {
    const child = Boolean(parent);
    const expanded = open[c._id] !== false;
    const productsLink = child ? `/admin/products?category=${encodeURIComponent(parent.name)}&q=${encodeURIComponent(c.name)}` : `/admin/products?category=${encodeURIComponent(c.name)}`;
    return (
      <div
        key={c._id}
        className={`cat-row ${child ? 'child' : ''} ${drag?.id === c._id ? 'is-dragging' : ''} ${c.active ? '' : 'is-off'}`}
        draggable
        onDragStart={(e) => { e.stopPropagation(); setDrag({ id: c._id, i, list: list.map((x) => x._id).join() }); }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); e.stopPropagation(); dropOn(list, i); }}
        onDragEnd={() => setDrag(null)}
      >
        <span className="drag-handle" title="Drag to change the order"><Icon name="drag" size={15} /></span>
        {!child && (
          <button className="ab ab-sm ab-icon ab-ghost" onClick={() => setOpen((o) => ({ ...o, [c._id]: !expanded }))} aria-label={expanded ? 'Hide sub-categories' : 'Show sub-categories'} aria-expanded={expanded}>
            <Icon name={expanded ? 'chevronDown' : 'chevronRight'} size={15} />
          </button>
        )}
        {c.image?.url ? <img className="cat-img" src={c.image.url} alt="" /> : <span className="cat-img"><Icon name={child ? 'tag' : 'layers'} size={15} /></span>}
        <Link to={productsLink} className="grow cat-name" title={`See the products in ${c.name}`}>
          <strong>{c.name}</strong>
          <span className="muted small">{c.productCount} product{c.productCount === 1 ? '' : 's'}{!child ? ` · ${c.children.length} sub-categories` : ''}</span>
          {c.showInMenu === false && <Badge tone="" plain>Not in menu</Badge>}
        </Link>
        <span className="cat-acts">
          {child && (
            <select className="fi cat-move" value="" onChange={(e) => e.target.value && moveTo(c, e.target.value)} aria-label={`Move ${c.name} to another category`}>
              <option value="">Move to…</option>
              {tree.filter((t) => String(t._id) !== String(c.parent)).map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
            </select>
          )}
          <VisSwitch on={c.active} onChange={(v) => quick(c, { active: v }, v ? `${c.name} is visible` : `${c.name} hidden`)} />
          <button className="ab ab-sm ab-icon" onClick={() => setEdit({ ...blank(c.parent || ''), ...c, parent: c.parent || '' })} aria-label={`Edit ${c.name}`} title="Edit"><Icon name="edit" size={14} /></button>
          <button className="ab ab-sm ab-icon ab-ghost ab-danger" onClick={() => remove(c)} aria-label={`Delete ${c.name}`} title="Delete"><Icon name="trash" size={14} /></button>
        </span>
      </div>
    );
  };

  const editing = edit?._id ? tree?.flatMap((t) => [t, ...t.children]).find((x) => x._id === edit._id) : null;
  const hasChildren = Boolean(editing && !editing.parent && editing.children?.length);

  return (
    <div>
      <PageHead
        title="Categories"
        sub="Main categories (Men, Women, Kids…) and their sub-categories (Kurta, Lehenga…). Click a name to see its products. Drag ⋮⋮ to change the order in the menu."
        actions={<button className="ab ab-primary" onClick={() => setEdit(blank())}><Icon name="plus" size={15} /> Add category</button>}
      />
      <Card pad={false}>
        {!tree ? <Loader /> : tree.length ? tree.map((c, i) => (
          <div key={c._id}>
            {row(c, tree, i)}
            {open[c._id] !== false && (
              <>
                {c.children.map((ch, j) => row(ch, c.children, j, c))}
                {!c.children.length && <div className="cat-row child muted small">No sub-categories yet — use “Add category” and choose this one as the parent.</div>}
              </>
            )}
          </div>
        )) : <Empty icon="layers" title="No categories yet" action={<button className="ab ab-primary" onClick={() => setEdit(blank())}>Add the first one</button>} />}
      </Card>

      <Dialog
        open={Boolean(edit)}
        onClose={() => setEdit(null)}
        title={edit?._id ? `Edit “${editing?.name || edit.name}”` : edit?.parent ? 'Add a sub-category' : 'Add a category'}
        onSubmit={save}
        footer={<><button type="button" className="ab" onClick={() => setEdit(null)}>Cancel</button><button className="ab ab-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button></>}
      >
        {edit && tree && (
          <>
            <div className="fgrid">
              <Field label="Name" help={edit._id ? 'Renaming also updates every product in it.' : undefined}>
                <input className="fi" autoFocus value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder={edit.parent ? 'e.g. Sharara set' : 'e.g. Indian wear'} />
              </Field>
              <Field label="Parent category" help={hasChildren ? 'This category has sub-categories, so it stays a main category.' : edit.parent ? 'It will be a sub-category of the one chosen.' : 'None = a main category of its own.'}>
                <select className="fi" value={edit.parent || ''} disabled={hasChildren} onChange={(e) => setEdit({ ...edit, parent: e.target.value })}>
                  <option value="">None — main category</option>
                  {tree.filter((t) => t._id !== edit._id).map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Short description" optional help="Shown at the top of the shop page for this category.">
              <textarea className="fi" rows={2} value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
            </Field>
            <Field label="Picture" optional help="Used in menus and on the home page. If empty, a product photo is used.">
              <MediaPicker value={edit.image} onChange={(m) => setEdit({ ...edit, image: m })} />
            </Field>
            <div className="toggle-grid">
              <Toggle checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} label="Visible in the shop" />
              <Toggle checked={edit.showInMenu !== false} onChange={(v) => setEdit({ ...edit, showInMenu: v })} label={edit.parent ? 'Show in the header menu dropdown' : 'Show in the header menu'} />
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
