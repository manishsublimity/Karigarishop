import mongoose from 'mongoose';
import Booking, { BOOKING_STAGES, GARMENTS, GARMENTS_BY } from '../models/Booking.js';
import Setting from '../models/Setting.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { uploadMany, deleteImages } from '../config/cloudinary.js';

const STAFF_FIELDS = 'name phone role speciality';
const CREW_ROLES = { designer: ['designer', 'admin', 'manager'], measurer: ['measurer', 'tailor', 'admin', 'manager'], delivery: ['delivery', 'measurer', 'admin', 'manager'] };
const isBoss = (u) => ['admin', 'manager'].includes(u?.role);
/** Every booking this person is on — as lead tailor or in the crew. */
const onJob = (id) => ({ $or: [{ assignedTo: id }, { 'crew.designer': id }, { 'crew.measurer': id }, { 'crew.delivery': id }] });
const isOnJob = (bk, id) => [bk.assignedTo, bk.crew?.designer, bk.crew?.measurer, bk.crew?.delivery].some((x) => x && String(x._id || x) === String(id));
const populateCrew = (q) => q.populate('assignedTo', STAFF_FIELDS).populate('crew.designer', STAFF_FIELDS).populate('crew.measurer', STAFF_FIELDS).populate('crew.delivery', STAFF_FIELDS);
const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const toDate = (v) => {
  if (v === null || v === '') return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new ApiError(400, 'Invalid date');
  return d;
};

// GET /api/bookings/meta (public)
export const bookingMeta = asyncHandler(async (req, res) => {
  const s = await Setting.get();
  res.json({ garments: GARMENTS, garmentsBy: GARMENTS_BY, stages: BOOKING_STAGES, timeSlots: s.timeSlots, minLeadDays: s.minLeadDays, city: s.city });
});

// POST /api/bookings  (public, multipart: fields + images[] reference designs)
export const createBooking = asyncHandler(async (req, res) => {
  const b = req.body;
  const s = await Setting.get();

  const pin = String(b.pincode || '').trim();
  const area = s.pincodes.find((p) => p.pincode === pin && p.active);
  if (!area) throw new ApiError(400, `Sorry, we don't serve pincode ${pin || '—'} yet. We currently visit selected areas of ${s.city}.`);

  const list = GARMENTS_BY[b.forWhom];
  if (list && b.garment && !list.includes(b.garment)) throw new ApiError(400, `Choose what to stitch from the ${b.forWhom} list`);

  const date = toDate(b.date);
  if (!date) throw new ApiError(400, 'Choose a visit date');
  const earliest = startOfDay(Date.now() + s.minLeadDays * 864e5);
  if (startOfDay(date) < earliest) throw new ApiError(400, 'Please choose a date from today onwards');
  if (!s.timeSlots.includes(b.timeSlot)) throw new ApiError(400, 'Choose one of the available time slots');

  const files = Array.isArray(req.files) ? req.files : [];
  const designImages = files.length ? await uploadMany(files, { sub: 'bookings' }) : [];
  try {
    const booking = await Booking.create({
      user: req.user?._id,
      name: b.name, phone: b.phone, email: b.email,
      forWhom: b.forWhom, garment: b.garment, quantity: b.quantity,
      fabric: b.fabric, design: b.design, designImages, designLink: b.designLink, measurement: b.measurement,
      date, timeSlot: b.timeSlot,
      address: b.address, landmark: b.landmark, pincode: pin, area: area.area, city: s.city,
      notes: b.notes,
      timeline: [{ status: 'New', note: 'Booking received', by: 'Customer' }],
    });
    res.status(201).json({ code: booking.code, _id: booking._id, date: booking.date, timeSlot: booking.timeSlot, area: booking.area });
  } catch (err) {
    await deleteImages(designImages.map((i) => i.public_id));
    throw err;
  }
});

/** Customer-facing view: no internal notes or staff phone numbers. */
const publicView = (bk) => ({
  code: bk.code, status: bk.status, progress: bk.progress, garment: bk.garment, quantity: bk.quantity,
  date: bk.date, timeSlot: bk.timeSlot, area: bk.area, createdAt: bk.createdAt,
  estimatedCompletion: bk.estimatedCompletion, deliveryDate: bk.deliveryDate, deliveredAt: bk.deliveredAt,
  assignedTo: bk.assignedTo ? { name: bk.assignedTo.name } : null,
  timeline: bk.timeline.map(({ status, note, at }) => ({ status, note, at })),
});

// GET /api/bookings/track?code=KT-XXXXXX&phone=9876543210  (public)
export const trackBooking = asyncHandler(async (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const phone = String(req.query.phone || '').trim();
  if (!code || !/^\d{10}$/.test(phone)) throw new ApiError(400, 'Enter your booking ID and 10-digit mobile number');
  const bk = await Booking.findOne({ code, phone }).populate('assignedTo', 'name');
  if (!bk) throw new ApiError(404, 'No booking found with these details');
  res.json(publicView(bk));
});

// GET /api/bookings/mine  (signed-in customer)
export const myBookings = asyncHandler(async (req, res) => {
  // only bookings made while signed in: a phone number typed at sign-up is not proof that it's theirs.
  // Bookings made without signing in are found on the Track page (booking ID + phone).
  const list = await Booking.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('assignedTo', 'name');
  res.json(list.map(publicView));
});

/* ------------------------------ ADMIN ------------------------------ */

// GET /api/admin/bookings?status&assignedTo&q&page
export const listBookings = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 30;
  const filter = {};
  if (req.query.status === 'open') filter.status = { $nin: ['Delivered', 'Cancelled'] };
  else if (req.query.status) filter.status = req.query.status;
  if (req.query.assignedTo === 'none') filter.assignedTo = null;
  else if (mongoose.isValidObjectId(req.query.assignedTo)) filter.assignedTo = req.query.assignedTo;
  if (req.query.q) {
    const rx = { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    filter.$or = [{ code: rx }, { name: rx }, { phone: rx }, { area: rx }];
  }
  const [list, total, counts] = await Promise.all([
    populateCrew(Booking.find(filter).sort({ date: 1, createdAt: -1 }).skip((page - 1) * limit).limit(limit)),
    Booking.countDocuments(filter),
    Booking.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  res.json({ bookings: list, page, pages: Math.ceil(total / limit) || 1, total, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
});

// GET /api/admin/bookings/:id
export const getBooking = asyncHandler(async (req, res) => {
  const bk = await populateCrew(Booking.findById(req.params.id));
  if (!bk) throw new ApiError(404, 'Booking not found');
  if (!isBoss(req.user) && !isOnJob(bk, req.user._id)) throw new ApiError(404, 'Booking not found');
  res.json(bk);
});

/**
 * PATCH /api/admin/bookings/:id  and  /api/staff/bookings/:id
 * Admin may change everything; staff may only update their own job's progress & dates.
 */
export const updateBooking = asyncHandler(async (req, res) => {
  const bk = await Booking.findById(req.params.id);
  if (!bk) throw new ApiError(404, 'Booking not found');
  const isAdmin = isBoss(req.user);
  if (!isAdmin && !isOnJob(bk, req.user._id)) throw new ApiError(404, 'Booking not found');

  const b = req.body;
  const events = [];
  // Forms send the current status back unchanged; only treat it as a change if it differs
  // from what was stored *before* this request (assignment may auto-advance New → Assigned).
  const originalStatus = bk.status;
  const statusChanged = b.status !== undefined && b.status !== originalStatus;

  if (isAdmin && b.assignedTo !== undefined) {
    if (b.assignedTo) {
      const staff = await User.findOne({ _id: b.assignedTo, role: { $nin: ['user', 'measurer', 'delivery'] }, active: true });
      if (!staff) throw new ApiError(400, 'Choose an active team member');
      if (String(bk.assignedTo) !== String(staff._id)) {
        bk.assignedTo = staff._id;
        const autoAdvance = !statusChanged && ['New', 'Confirmed'].includes(bk.status);
        if (autoAdvance) bk.status = 'Assigned';
        events.push({ status: bk.status, note: `Assigned to ${staff.name}` });
      }
    } else {
      bk.assignedTo = null;
    }
  }

  if (isAdmin && b.crew && typeof b.crew === 'object') {
    for (const role of Object.keys(CREW_ROLES)) {
      if (b.crew[role] === undefined) continue;
      const cur = bk.crew?.[role] ? String(bk.crew[role]) : '';
      if (!b.crew[role]) {
        if (cur) { bk.set(`crew.${role}`, null); events.push({ status: bk.status, note: `${role} removed` }); }
        continue;
      }
      if (cur === String(b.crew[role])) continue;
      // eslint-disable-next-line no-await-in-loop
      const person = await User.findOne({ _id: b.crew[role], role: { $nin: ['user', ...['admin', 'manager', 'designer', 'tailor', 'measurer', 'delivery'].filter((x) => !CREW_ROLES[role].includes(x))] }, active: true });
      if (!person) throw new ApiError(400, `Choose an active team member for ${role}`);
      bk.set(`crew.${role}`, person._id);
      events.push({ status: bk.status, note: `${role === 'measurer' ? 'Measurement & pickup' : role === 'delivery' ? 'Delivery' : 'Designer'}: ${person.name}` });
    }
  }

  if (statusChanged) {
    if (!BOOKING_STAGES.includes(b.status)) throw new ApiError(400, 'Invalid status');
    if (!isAdmin && ['New', 'Confirmed', 'Cancelled'].includes(b.status)) throw new ApiError(403, 'Only the admin can set this status');
    if (bk.status === 'Cancelled' && !isAdmin) throw new ApiError(400, 'This booking was cancelled');
    bk.status = b.status;
    if (b.status === 'Delivered') bk.deliveredAt = new Date();
    events.push({ status: b.status, note: b.note || '' });
  } else if (b.note) {
    events.push({ status: bk.status, note: b.note });
  }

  ['estimatedCompletion', 'pickupDate', 'packagingDate', 'deliveryDate'].forEach((k) => {
    if (b[k] !== undefined) bk[k] = toDate(b[k]);
  });
  if (isAdmin) {
    if (b.quotedPrice !== undefined) bk.quotedPrice = b.quotedPrice === '' ? undefined : Number(b.quotedPrice);
    if (b.priority !== undefined) bk.priority = b.priority;
    if (b.date !== undefined) bk.date = toDate(b.date);
    if (b.timeSlot !== undefined) bk.timeSlot = b.timeSlot;
    if (b.internalNotes !== undefined) bk.internalNotes = b.internalNotes;
  }

  events.forEach((e) => bk.timeline.push({ ...e, by: `${req.user.name} (${req.user.role})` }));
  await bk.save();
  await bk.populate([{ path: 'assignedTo', select: STAFF_FIELDS }, { path: 'crew.designer', select: STAFF_FIELDS }, { path: 'crew.measurer', select: STAFF_FIELDS }, { path: 'crew.delivery', select: STAFF_FIELDS }]);
  res.json(bk);
});

// DELETE /api/admin/bookings/:id
export const deleteBooking = asyncHandler(async (req, res) => {
  const bk = await Booking.findByIdAndDelete(req.params.id);
  if (!bk) throw new ApiError(404, 'Booking not found');
  await deleteImages(bk.designImages.map((i) => i.public_id));
  res.json({ message: 'Booking deleted' });
});

/* ------------------------------ STAFF ------------------------------ */

// GET /api/staff/summary — numbers for the signed-in tailor/designer's "My work" page
export const staffSummary = asyncHandler(async (req, res) => {
  const mine = onJob(req.user._id);
  const now = startOfDay(Date.now());
  const weekEnd = new Date(now.getTime() + 7 * 864e5);
  const open = { ...mine, status: { $nin: ['Delivered', 'Cancelled'] } };
  const [byStatus, overdue, dueThisWeek, deliveredThisMonth, upcomingVisits] = await Promise.all([
    Booking.aggregate([{ $match: mine }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.countDocuments({ ...open, estimatedCompletion: { $lt: now } }),
    Booking.countDocuments({ ...open, estimatedCompletion: { $gte: now, $lt: weekEnd } }),
    Booking.countDocuments({ ...mine, status: 'Delivered', deliveredAt: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) } }),
    Booking.find({ ...open, date: { $gte: now, $lt: weekEnd } }).sort({ date: 1 }).limit(5).select('code name area date timeSlot garment status'),
  ]);
  const counts = Object.fromEntries(byStatus.map((c) => [c._id, c.n]));
  const openCount = Object.entries(counts).filter(([k]) => !['Delivered', 'Cancelled'].includes(k)).reduce((a, [, n]) => a + n, 0);
  res.json({ counts, open: openCount, overdue, dueThisWeek, deliveredThisMonth, upcomingVisits });
});

// GET /api/staff/bookings?status
export const staffBookings = asyncHandler(async (req, res) => {
  const filter = { ...onJob(req.user._id) };
  if (req.query.status === 'open') filter.status = { $nin: ['Delivered', 'Cancelled'] };
  else if (req.query.status) filter.status = req.query.status;
  const list = await populateCrew(Booking.find(filter).sort({ estimatedCompletion: 1, date: 1 }).select('-internalNotes'));
  // tell the person which part of each job is theirs
  res.json(list.map((bk) => {
    const me = String(req.user._id);
    const myRoles = [String(bk.assignedTo?._id || '') === me && 'Tailor', String(bk.crew?.designer?._id || '') === me && 'Designer', String(bk.crew?.measurer?._id || '') === me && 'Measurement & pickup', String(bk.crew?.delivery?._id || '') === me && 'Delivery'].filter(Boolean);
    return { ...bk.toJSON(), myRoles };
  }));
});
