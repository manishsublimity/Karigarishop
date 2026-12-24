import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/client';
import Loader from '../components/Loader';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';
import { PageHead, Card, Field, Toggle, Dialog, Empty, HelpBox, SearchBox, HexInput } from './kit';

const ICON = { admin: 'lock', manager: 'settings', designer: 'sparkle', tailor: 'scissors', measurer: 'measure', delivery: 'truck' };
const EMPTY = { name: '', email: '', phone: '', password: '', role: 'tailor', speciality: '' };
const tint = (hex) => (isInk(hex) ? 'var(--a-line-2)' : `${hex}1f`); // ~12% alpha
// very dark role colours (black / graphite) would vanish in dark mode — use the theme's text colour instead
function isInk(hex = '') { const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return false; const n = parseInt(m[1], 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 60; }
const ink = (hex) => (isInk(hex) ? 'var(--a-ink)' : `color-mix(in srgb, ${hex} 72%, var(--a-ink))`);

/** Role pill in the role's own colour. */
export function RolePill({ role }) {
  if (!role) return null;
  return <span className="role-pill" style={{ background: tint(role.color), color: ink(role.color), borderColor: isInk(role.color) ? 'var(--a-line)' : `${role.color}40` }}><i style={{ background: ink(role.color) }} />{role.label}</span>;
}

export default function Team() {
  const { user } = useAuth();
  const owner = user?.role === 'admin';
  const [team, setTeam] = useState(null);
  const [roles, setRoles] = useState([]);
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const [roleEdit, setRoleEdit] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => {
    api.get('/admin/team').then((r) => setTeam(r.data)).catch((e) => toast.error(errMsg(e)));
    api.get('/admin/roles').then((r) => setRoles(r.data)).catch(() => {});
  };
  useEffect(load, []);
  const roleOf = (k) => roles.find((r) => r.key === k) || { key: k, label: k, color: '#77777f' };

  const save = async () => {
    setBusy(true);
    try {
      if (edit._id) {
        const { email, workload, createdAt, ...rest } = edit;
        await api.put(`/admin/team/${edit._id}`, { ...rest, password: edit.password || undefined });
      } else await api.post('/admin/team', edit);
      toast.success(edit._id ? 'Saved' : `${edit.name} can now log in`);
      setEdit(null); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const saveRole = async () => {
    setBusy(true);
    try {
      if (roleEdit.key) await api.put(`/admin/roles/${roleEdit.key}`, roleEdit);
      else await api.post('/admin/roles', roleEdit);
      toast.success(roleEdit.key ? 'Role saved' : `“${roleEdit.label}” role created`);
      setRoleEdit(null); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const deleteRole = async (r) => {
    if (!window.confirm(`Delete the “${r.label}” role?`)) return;
    try { await api.delete(`/admin/roles/${r.key}`); toast.success('Role deleted'); setRoleEdit(null); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const toggleActive = async (m) => {
    try { await api.put(`/admin/team/${m._id}`, { active: !m.active }); toast.success(m.active ? `${m.name} can no longer log in` : `${m.name} reactivated`); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const set = (k) => (e) => setEdit((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const shown = (team || []).filter((m) => (!filter || m.role === filter) && (!q || `${m.name} ${m.email} ${m.phone}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <div>
      <PageHead
        title="Team & roles"
        sub="Everyone who works on orders and tailoring jobs. Each person logs in with their own email and sees only what their role allows."
        actions={owner && <>
          <button className="ab" onClick={() => setRoleEdit({ label: '', color: '#2054c9', description: '' })}><Icon name="plus" size={15} /> New role</button>
          <button className="ab ab-primary" onClick={() => setEdit({ ...EMPTY })}><Icon name="plus" size={15} /> Add team member</button>
        </>}
      />
      {!owner && <HelpBox tone="amber">Only the owner can add people, change roles or colours.</HelpBox>}

      <div className="team-layout">
        <Card title="Roles" icon="team" pad={false} sub="Click a role to see its people">
          <div className="role-list">
            <button className={`role-row ${!filter ? 'on' : ''}`} onClick={() => setFilter('')}>
              <span className="role-dot" style={{ background: 'var(--a-ink)', color: 'var(--a-on-ink)' }}><Icon name="users" size={13} /></span>
              <span className="grow"><strong>Everyone</strong></span><em>{team?.length ?? '·'}</em>
            </button>
            {roles.map((r) => (
              <div key={r.key} className={`role-row ${filter === r.key ? 'on' : ''}`} role="button" tabIndex={0} onClick={() => setFilter(filter === r.key ? '' : r.key)} onKeyDown={(e) => e.key === 'Enter' && setFilter(r.key)}>
                <span className="role-dot" style={{ background: r.color }}><Icon name={ICON[r.key] || 'user'} size={13} /></span>
                <span className="grow"><strong>{r.label}{!r.builtIn && <span className="muted small"> · custom</span>}</strong><span className="muted small">{r.description}</span></span>
                <em>{r.people}</em>
                {owner && <button className="ab ab-sm ab-icon ab-ghost" onClick={(e) => { e.stopPropagation(); setRoleEdit({ ...r }); }} aria-label={`Edit role ${r.label}`}><Icon name="edit" size={13} /></button>}
              </div>
            ))}
          </div>
        </Card>

        <div>
          <div className="toolbar2"><SearchBox value={q} onChange={setQ} placeholder="Find a person…" /></div>
          <Card pad={false}>
            {!team ? <Loader /> : shown.length ? (
              <div className="tw">
                <table className="t">
                  <thead><tr><th>Person</th><th>Role</th><th className="n-r">Open jobs</th><th className="n-r">Overdue</th><th className="n-r">Delivered</th><th>Can log in</th><th /></tr></thead>
                  <tbody>
                    {shown.map((m) => (
                      <tr key={m._id} className={m.active ? '' : 'off'}>
                        <td>
                          <span className="cell-main">
                            <span className="adm-avatar" style={{ background: tint(roleOf(m.role).color), color: ink(roleOf(m.role).color) }}>{m.name[0]}</span>
                            <span><strong>{m.name}</strong><span className="muted">{m.email}{m.phone ? ` · ${m.phone}` : ''}</span>{m.speciality && <span className="muted small" style={{ display: 'block' }}>{m.speciality}</span>}</span>
                          </span>
                        </td>
                        <td><RolePill role={roleOf(m.role)} /></td>
                        <td className="n-r">{m.workload.open}</td>
                        <td className="n-r" style={{ color: m.workload.overdue ? 'var(--a-red)' : undefined, fontWeight: m.workload.overdue ? 700 : 400 }}>{m.workload.overdue}</td>
                        <td className="n-r">{m.workload.delivered}</td>
                        <td><Toggle checked={m.active} disabled={!owner || m._id === user?._id} onChange={() => toggleActive(m)} /></td>
                        <td className="act">{owner && <button className="ab ab-sm" onClick={() => setEdit({ ...m, password: '' })}><Icon name="edit" size={13} /> Edit</button>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon="team" title={filter ? `Nobody is “${roleOf(filter).label}” yet` : 'No team members yet'} action={owner && <button className="ab ab-primary" onClick={() => setEdit({ ...EMPTY, role: filter || 'tailor' })}>Add someone</button>} />}
          </Card>
        </div>
      </div>

      <Dialog open={Boolean(edit)} onClose={() => setEdit(null)} wide title={edit?._id ? `Edit ${edit.name}` : 'Add a team member'} onSubmit={save}
        footer={<><button type="button" className="ab" onClick={() => setEdit(null)}>Cancel</button><button className="ab ab-primary" disabled={busy}>{busy ? 'Saving…' : edit?._id ? 'Save' : 'Add & create login'}</button></>}>
        {edit && (
          <>
            <div className="fgrid">
              <Field label="Full name"><input className="fi" value={edit.name} onChange={set('name')} required /></Field>
              <Field label="Mobile" optional><input className="fi" value={edit.phone || ''} onChange={set('phone')} inputMode="numeric" maxLength={10} /></Field>
              <Field label="Email (used to log in)" className="span-2"><input className="fi" type="email" value={edit.email} onChange={set('email')} required disabled={Boolean(edit._id)} /></Field>
              <Field label={edit._id ? 'New password' : 'Password'} optional={Boolean(edit._id)} help={edit._id ? 'Leave empty to keep the current password.' : 'At least 6 characters. Share it with them privately.'}>
                <input className="fi" type="text" value={edit.password} onChange={set('password')} minLength={edit._id ? 0 : 6} required={!edit._id} autoComplete="new-password" />
              </Field>
              <Field label="Speciality" optional><input className="fi" value={edit.speciality || ''} onChange={set('speciality')} placeholder="Blouses, lehengas, sherwanis…" /></Field>
            </div>
            <span className="fld-label">Role</span>
            <div className="role-pick">
              {roles.map((r) => (
                <button key={r.key} type="button" className={`role-opt ${edit.role === r.key ? 'on' : ''}`} style={edit.role === r.key ? { borderColor: r.color, background: tint(r.color) } : undefined} onClick={() => set('role')(r.key)} aria-pressed={edit.role === r.key}>
                  <span className="role-dot" style={{ background: r.color }}><Icon name={ICON[r.key] || 'user'} size={12} /></span>
                  <span><strong>{r.label}</strong><em>{r.description}</em></span>
                </button>
              ))}
            </div>
          </>
        )}
      </Dialog>

      <Dialog open={Boolean(roleEdit)} onClose={() => setRoleEdit(null)} title={roleEdit?.key ? `Role — ${roleEdit.label}` : 'New role'} onSubmit={saveRole}
        footer={<>
          {roleEdit?.key && !roleEdit.builtIn && <button type="button" className="ab ab-danger" style={{ marginRight: 'auto' }} onClick={() => deleteRole(roleEdit)}><Icon name="trash" size={14} /> Delete role</button>}
          <button type="button" className="ab" onClick={() => setRoleEdit(null)}>Cancel</button><button className="ab ab-primary" disabled={busy}>Save</button>
        </>}>
        {roleEdit && (
          <>
            <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'nowrap' }}>
              <div className="fld"><span className="fld-label">Colour</span><HexInput value={roleEdit.color} onChange={(v) => setRoleEdit({ ...roleEdit, color: v })} /></div>
              <Field label="Role name" className="grow"><input className="fi" autoFocus value={roleEdit.label} onChange={(e) => setRoleEdit({ ...roleEdit, label: e.target.value })} placeholder="e.g. Embroidery karigar" /></Field>
            </div>
            <Field label="What they do" optional><textarea className="fi" rows={2} value={roleEdit.description || ''} onChange={(e) => setRoleEdit({ ...roleEdit, description: e.target.value })} /></Field>
            <div className="row" style={{ gap: 8 }}><span className="muted small">Preview:</span><RolePill role={{ label: roleEdit.label || 'Role', color: roleEdit.color }} /></div>
            {!roleEdit.key && <HelpBox>People with a custom role log in to <strong>My tasks</strong> and can be put on any slot of a tailoring booking.</HelpBox>}
          </>
        )}
      </Dialog>
    </div>
  );
}
