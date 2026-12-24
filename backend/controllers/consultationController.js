import Consultation, { CONSULT_STATUSES, CONSULT_TOPICS, CONSULT_MODES } from '../models/Consultation.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { uploadMany, deleteImages } from '../config/cloudinary.js';

// GET /api/consultations/meta (public)
export const consultMeta = asyncHandler(async (req, res) => {
  const s = await Setting.get();
  res.json({ topics: CONSULT_TOPICS, modes: CONSULT_MODES, timeSlots: s.timeSlots });
});

// POST /api/consultations (public, multipart: fields + images[])
export const createConsultation = asyncHandler(async (req, res) => {
  const b = req.body;
  const files = Array.isArray(req.files) ? req.files : [];
  const images = files.length ? await uploadMany(files, { sub: 'consultations' }) : [];
  let preferredDate;
  if (b.preferredDate) {
    preferredDate = new Date(b.preferredDate);
    if (Number.isNaN(preferredDate.getTime())) throw new ApiError(400, 'Invalid date');
  }
  try {
    const c = await Consultation.create({
      user: req.user?._id, name: b.name, phone: b.phone, email: b.email,
      topic: b.topic, mode: b.mode, preferredDate, timeSlot: b.timeSlot, budget: b.budget, message: b.message, images,
    });
    res.status(201).json({ code: c.code, _id: c._id });
  } catch (err) {
    await deleteImages(images.map((i) => i.public_id));
    throw err;
  }
});

// GET /api/admin/consultations?status   — admin sees all; designers see theirs (via /api/staff)
export const listConsultations = asyncHandler(async (req, res) => {
  const filter = ['admin', 'manager'].includes(req.user.role) ? {} : { assignedTo: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  res.json(await Consultation.find(filter).sort({ createdAt: -1 }).limit(300).populate('assignedTo', 'name role'));
});

// DELETE /api/admin/consultations/:id
export const deleteConsultation = asyncHandler(async (req, res) => {
  const c = await Consultation.findByIdAndDelete(req.params.id);
  if (!c) throw new ApiError(404, 'Consultation not found');
  await deleteImages(c.images.map((i) => i.public_id));
  res.json({ message: 'Deleted' });
});

// PATCH /api/admin/consultations/:id  { status, assignedTo, staffNotes }
export const updateConsultation = asyncHandler(async (req, res) => {
  const c = await Consultation.findById(req.params.id);
  if (!c) throw new ApiError(404, 'Consultation not found');
  const isAdmin = ['admin', 'manager'].includes(req.user.role);
  if (!isAdmin && String(c.assignedTo) !== String(req.user._id)) throw new ApiError(404, 'Consultation not found');

  const { status, assignedTo, staffNotes } = req.body;
  if (status !== undefined) {
    if (!CONSULT_STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');
    c.status = status;
  }
  if (isAdmin && assignedTo !== undefined) {
    if (assignedTo) {
      const staff = await User.findOne({ _id: assignedTo, role: { $in: ['designer', 'tailor', 'admin'] }, active: true });
      if (!staff) throw new ApiError(400, 'Choose an active team member');
      c.assignedTo = staff._id;
    } else c.assignedTo = null;
  }
  if (staffNotes !== undefined) c.staffNotes = staffNotes;
  await c.save();
  await c.populate('assignedTo', 'name role');
  res.json(c);
});
