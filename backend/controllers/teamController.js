import User from '../models/User.js';
import Role from '../models/Role.js';

const crewMatch = (ids) => ({ $or: [{ assignedTo: { $in: ids } }, { 'crew.designer': { $in: ids } }, { 'crew.measurer': { $in: ids } }, { 'crew.delivery': { $in: ids } }] });
import Booking from '../models/Booking.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

// GET /api/admin/team — staff with their current workload
export const listTeam = asyncHandler(async (req, res) => {
  const staff = await User.find({ role: { $ne: 'user' } }).sort({ role: 1, name: 1 });
  const load = await Booking.aggregate([
    { $match: crewMatch(staff.map((s) => s._id)) },
    { $project: { status: 1, estimatedCompletion: 1, who: { $setUnion: [[{ $ifNull: ['$assignedTo', null] }, { $ifNull: ['$crew.designer', null] }, { $ifNull: ['$crew.measurer', null] }, { $ifNull: ['$crew.delivery', null] }]] } } },
    { $unwind: '$who' },
    { $match: { who: { $ne: null } } },
    {
      $group: {
        _id: '$who',
        open: { $sum: { $cond: [{ $in: ['$status', ['Delivered', 'Cancelled']] }, 0, 1] } },
        delivered: { $sum: { $cond: [{ $eq: ['$status', 'Delivered'] }, 1, 0] } },
        overdue: {
          $sum: {
            $cond: [{ $and: [{ $not: { $in: ['$status', ['Delivered', 'Cancelled']] } }, { $lt: ['$estimatedCompletion', new Date()] }, { $ne: ['$estimatedCompletion', null] }] }, 1, 0],
          },
        },
      },
    },
  ]);
  const byId = new Map(load.map((l) => [String(l._id), l]));
  res.json(staff.map((s) => ({ ...s.toPublic(), createdAt: s.createdAt, workload: byId.get(String(s._id)) || { open: 0, delivered: 0, overdue: 0 } })));
});

// POST /api/admin/team  { name, email, phone, password, role, speciality }
export const createMember = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, speciality } = req.body;
  if (!role || role === 'user' || !(await Role.isValid(role))) throw new ApiError(400, 'Choose a role for this team member');
  if (!password || password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
  if (await User.exists({ email: String(email || '').toLowerCase() })) throw new ApiError(400, 'A user with this email already exists');
  const u = await User.create({ name, email, phone, password, role, speciality });
  res.status(201).json(u.toPublic());
});

// PUT /api/admin/team/:id  { name, phone, role, speciality, active, password? }
export const updateMember = asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id).select('+password');
  if (!u || u.role === 'user') throw new ApiError(404, 'Team member not found');
  const { name, phone, role, speciality, active, password } = req.body;
  const selfEdit = String(u._id) === String(req.user._id);
  if (selfEdit && (active === false || (role && role !== 'admin'))) throw new ApiError(400, "You can't deactivate or demote your own account");
  if (name !== undefined) u.name = name;
  if (phone !== undefined) u.phone = phone;
  if (speciality !== undefined) u.speciality = speciality;
  if (role !== undefined) {
    if (role === 'user' || !(await Role.isValid(role))) throw new ApiError(400, 'Invalid role');
    u.role = role;
  }
  if (active !== undefined) u.active = Boolean(active);
  if (password) {
    if (password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
    u.password = password;
  }
  await u.save();
  res.json(u.toPublic());
});
