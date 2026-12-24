import slugify from 'slugify';
import Role, { BUILT_IN_ROLES } from '../models/Role.js';
import User from '../models/User.js';
import ActivityLog, { LOG_MODULES } from '../models/ActivityLog.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

const clean = (v, n) => String(v ?? '').trim().slice(0, n);
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : undefined);

// GET /api/admin/roles — every role with how many people have it
export const listRoles = asyncHandler(async (req, res) => {
  const [roles, counts] = await Promise.all([Role.all(), User.aggregate([{ $match: { role: { $ne: 'user' } } }, { $group: { _id: '$role', n: { $sum: 1 } } }])]);
  res.json(roles.map((r) => ({ ...r, people: counts.find((c) => c._id === r.key)?.n || 0 })));
});

// POST /api/admin/roles  { label, color, description } — a custom role
export const createRole = asyncHandler(async (req, res) => {
  const label = clean(req.body.label, 40);
  if (!label) throw new ApiError(400, 'Give the role a name');
  const key = slugify(label, { lower: true, strict: true }).slice(0, 30);
  if (!key || key === 'user' || BUILT_IN_ROLES.some((r) => r.key === key) || (await Role.exists({ key }))) throw new ApiError(400, `A role called “${label}” already exists`);
  const role = await Role.create({ key, label, color: color(req.body.color) || '#77777f', description: clean(req.body.description, 200) });
  res.status(201).json(role);
});

// PUT /api/admin/roles/:key  { label, color, description } — rename / recolour (built-in or custom)
export const updateRole = asyncHandler(async (req, res) => {
  const { key } = req.params;
  const built = BUILT_IN_ROLES.find((r) => r.key === key);
  if (!built && !(await Role.exists({ key }))) throw new ApiError(404, 'Role not found');
  const set = {};
  if (req.body.label !== undefined) { set.label = clean(req.body.label, 40); if (!set.label) throw new ApiError(400, 'Give the role a name'); }
  if (req.body.color !== undefined) { set.color = color(req.body.color); if (!set.color) throw new ApiError(400, 'Pick a colour'); }
  if (req.body.description !== undefined) set.description = clean(req.body.description, 200);
  const role = await Role.findOneAndUpdate({ key }, { $set: set, $setOnInsert: { key, builtIn: Boolean(built), ...(built && !set.label && { label: built.label }) } }, { new: true, upsert: true, setDefaultsOnInsert: true });
  res.json(role);
});

// DELETE /api/admin/roles/:key — custom roles only, and only when nobody has it
export const deleteRole = asyncHandler(async (req, res) => {
  const { key } = req.params;
  if (BUILT_IN_ROLES.some((r) => r.key === key)) throw new ApiError(400, 'Built-in roles can be renamed but not deleted');
  const people = await User.countDocuments({ role: key });
  if (people) throw new ApiError(400, `${people} team member${people > 1 ? 's have' : ' has'} this role — give them another role first`);
  await Role.deleteOne({ key });
  res.json({ message: 'Role deleted' });
});

/* ------------------------------ activity log ------------------------------ */

// GET /api/admin/logs?module&page
export const listLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 40;
  const filter = LOG_MODULES.includes(req.query.module) ? { module: req.query.module } : {};
  const [logs, total, counts] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    ActivityLog.countDocuments(filter),
    ActivityLog.aggregate([{ $group: { _id: '$module', n: { $sum: 1 } } }]),
  ]);
  res.json({ logs, page, pages: Math.ceil(total / limit) || 1, total, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
});

// DELETE /api/admin/logs  { ids } | { module } | { all: true }
export const deleteLogs = asyncHandler(async (req, res) => {
  const { ids, module, all } = req.body || {};
  let filter;
  if (Array.isArray(ids) && ids.length) filter = { _id: { $in: ids } };
  else if (LOG_MODULES.includes(module)) filter = { module };
  else if (all === true) filter = {};
  else throw new ApiError(400, 'Choose what to delete');
  const r = await ActivityLog.deleteMany(filter);
  res.json({ message: `${r.deletedCount} log entr${r.deletedCount === 1 ? 'y' : 'ies'} deleted` });
});
