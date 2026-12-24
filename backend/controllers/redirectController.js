import Redirect from '../models/Redirect.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

const norm = (p) => {
  const s = String(p || '').trim();
  if (/^https?:\/\//.test(s)) return s;
  return (`/${s.replace(/^\/+/, '')}`).replace(/\/+$/, '') || '/';
};

// GET /api/redirects (public) — the website checks the visitor's address against these
export const publicRedirects = asyncHandler(async (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json(await Redirect.find({ active: true }, 'from to type').lean());
});

// POST /api/redirects/hit { from } (public) — count how often a redirect is used
export const hitRedirect = asyncHandler(async (req, res) => {
  await Redirect.updateOne({ from: norm(req.body.from) }, { $inc: { hits: 1 } });
  res.json({ ok: true });
});

// GET /api/admin/redirects
export const listRedirects = asyncHandler(async (req, res) => {
  res.json(await Redirect.find().sort({ createdAt: -1 }));
});

// POST /api/admin/redirects  { from, to, type, note }
export const createRedirect = asyncHandler(async (req, res) => {
  const from = norm(req.body.from);
  const to = norm(req.body.to);
  if (from === to) throw new ApiError(400, 'The old and new address are the same');
  if (await Redirect.exists({ from })) throw new ApiError(400, `${from} already redirects somewhere`);
  res.status(201).json(await Redirect.create({ from, to, type: Number(req.body.type) === 302 ? 302 : 301, note: req.body.note }));
});

// PUT /api/admin/redirects/:id
export const updateRedirect = asyncHandler(async (req, res) => {
  const r = await Redirect.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Redirect not found');
  if (req.body.from !== undefined) r.from = norm(req.body.from);
  if (req.body.to !== undefined) r.to = norm(req.body.to);
  if (req.body.type !== undefined) r.type = Number(req.body.type) === 302 ? 302 : 301;
  if (req.body.active !== undefined) r.active = Boolean(req.body.active);
  if (req.body.note !== undefined) r.note = req.body.note;
  await r.save();
  res.json(r);
});

// DELETE /api/admin/redirects/:id
export const deleteRedirect = asyncHandler(async (req, res) => {
  await Redirect.findByIdAndDelete(req.params.id);
  res.json({ message: 'Redirect deleted' });
});
