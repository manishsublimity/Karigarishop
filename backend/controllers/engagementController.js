import Appointment, { APPOINTMENT_STATUSES, APPOINTMENT_SERVICES } from '../models/Appointment.js';
import Subscriber from '../models/Subscriber.js';
import Message, { MESSAGE_TOPICS } from '../models/Message.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

// POST /api/appointments  (public)
export const createAppointment = asyncHandler(async (req, res) => {
  const { name, phone, email, service, preferredDate, mode, city, notes } = req.body;
  const date = new Date(preferredDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(date.getTime()) || date < today) throw new ApiError(400, 'Please choose a valid future date');

  const appt = await Appointment.create({ name, phone, email, service, preferredDate: date, mode, city, notes });
  res.status(201).json({ _id: appt._id, message: 'Appointment request received' });
});

// GET /api/appointments/meta (public)
export const appointmentMeta = (req, res) => res.json({ services: APPOINTMENT_SERVICES });

// POST /api/newsletter  (public)
export const subscribe = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ApiError(400, 'Please enter a valid email');
  await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  res.status(201).json({ message: 'Subscribed' });
});

// GET /api/admin/appointments?status
export const listAppointments = asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  res.json(await Appointment.find(filter).sort({ createdAt: -1 }).limit(200));
});

// PUT /api/admin/appointments/:id  { status }
export const updateAppointment = asyncHandler(async (req, res) => {
  if (!APPOINTMENT_STATUSES.includes(req.body.status)) throw new ApiError(400, 'Invalid status');
  const appt = await Appointment.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!appt) throw new ApiError(404, 'Appointment not found');
  res.json(appt);
});

// GET /api/contact/meta (public)
export const contactMeta = (req, res) => res.json({ topics: MESSAGE_TOPICS });

// POST /api/contact  (public)
export const createMessage = asyncHandler(async (req, res) => {
  const { name, email, phone, topic, orderId, message } = req.body;
  await Message.create({ name, email, phone, topic, orderId, message });
  res.status(201).json({ message: 'Message received' });
});

// GET /api/admin/messages?resolved=true|false
export const listMessages = asyncHandler(async (req, res) => {
  const filter = req.query.resolved === undefined || req.query.resolved === '' ? {} : { resolved: req.query.resolved === 'true' };
  res.json(await Message.find(filter).sort({ createdAt: -1 }).limit(300));
});

// PUT /api/admin/messages/:id  { resolved }
export const updateMessage = asyncHandler(async (req, res) => {
  const msg = await Message.findByIdAndUpdate(req.params.id, { resolved: Boolean(req.body.resolved) }, { new: true });
  if (!msg) throw new ApiError(404, 'Message not found');
  res.json(msg);
});

// GET /api/admin/subscribers
export const listSubscribers = asyncHandler(async (req, res) => {
  res.json(await Subscriber.find().sort({ createdAt: -1 }).limit(500));
});
