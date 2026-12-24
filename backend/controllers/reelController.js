import mongoose from 'mongoose';
import Reel from '../models/Reel.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { uploadMany, deleteImages, youtubeId } from '../config/cloudinary.js';

const PRODUCT_FIELDS = 'name slug price mrp images color category';

// GET /api/reels (public)
export const publicReels = asyncHandler(async (req, res) => {
  const filter = { active: true };
  // Demo reels are never served by the live site.
  if (process.env.NODE_ENV === 'production') filter.isSample = { $ne: true };
  if (req.query.tag) filter.tags = String(req.query.tag);
  res.json(await Reel.find(filter).sort({ order: 1, createdAt: -1 }).limit(Math.min(48, parseInt(req.query.limit, 10) || 24)).populate('product', PRODUCT_FIELDS));
});

// GET /api/admin/reels
export const listReels = asyncHandler(async (req, res) => {
  res.json(await Reel.find().sort({ order: 1, createdAt: -1 }).populate('product', PRODUCT_FIELDS));
});

const INSTAGRAM = /^https?:\/\/(www\.)?instagram\.com\/(reel|p|tv)\/[\w-]+/i;

async function applyBody(r, req) {
  const b = req.body;
  ['title', 'handle', 'badge', 'link'].forEach((k) => {
    if (b[k] !== undefined) r[k] = String(b[k]).trim();
  });
  if (b.active !== undefined) r.active = b.active === true || b.active === 'true';
  if (b.tags !== undefined) r.tags = [...new Set(String(b.tags).split(',').map((t) => t.trim()).filter(Boolean))].slice(0, 12);
  if (b.order !== undefined) r.order = parseInt(b.order, 10) || 0;
  if (b.product !== undefined) {
    if (b.product && !mongoose.isValidObjectId(b.product)) throw new ApiError(400, 'Invalid product');
    r.product = b.product || undefined;
  }

  const old = [];
  const video = req.files?.video?.[0];
  const poster = req.files?.photo?.[0];
  if (video) {
    const [up] = await uploadMany([video], { sub: 'reels' });
    if (r.video?.public_id) old.push(r.video.public_id);
    r.video = { ...up, kind: 'file' };
  } else if (b.videoUrl) {
    const url = String(b.videoUrl).trim();
    const yt = youtubeId(url);
    if (r.video?.public_id && !/^(yt|url):/.test(r.video.public_id)) old.push(r.video.public_id);
    if (yt) r.video = { url: `https://www.youtube.com/watch?v=${yt}`, public_id: `yt:${yt}`, kind: 'youtube' };
    else if (INSTAGRAM.test(url)) r.video = { url, public_id: 'url:instagram', kind: 'instagram' };
    else if (/^https:\/\/.+\.(mp4|webm|mov)(\?.*)?$/i.test(url)) r.video = { url, public_id: 'url:video', kind: 'file' };
    else throw new ApiError(400, 'Paste a YouTube / Instagram reel link or a direct .mp4 link — or upload the video');
  }
  if (poster) {
    const [up] = await uploadMany([poster], { sub: 'reels' });
    if (r.poster?.public_id) old.push(r.poster.public_id);
    r.poster = up;
  } else if (b.posterUrl) {
    r.poster = { url: String(b.posterUrl).trim(), public_id: 'url:poster' };
  }
  if (!r.video?.url) throw new ApiError(400, 'Add a video (upload, YouTube / Instagram link or .mp4 link)');
  return old;
}

export const createReel = asyncHandler(async (req, res) => {
  const r = new Reel();
  await applyBody(r, req);
  await r.save();
  res.status(201).json(await r.populate('product', PRODUCT_FIELDS));
});

export const updateReel = asyncHandler(async (req, res) => {
  const r = await Reel.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Reel not found');
  const old = await applyBody(r, req);
  await r.save();
  await deleteImages(old);
  res.json(await r.populate('product', PRODUCT_FIELDS));
});

// POST /api/admin/reels/bulk-delete  { ids }
export const bulkDeleteReels = asyncHandler(async (req, res) => {
  const ids = (req.body.ids || []).filter((id) => mongoose.isValidObjectId(id));
  const list = await Reel.find({ _id: { $in: ids } });
  await Reel.deleteMany({ _id: { $in: ids } });
  await deleteImages(list.flatMap((r) => [r.video?.public_id, r.poster?.public_id]));
  res.json({ message: `${list.length} reel${list.length === 1 ? '' : 's'} deleted` });
});

export const deleteReel = asyncHandler(async (req, res) => {
  const r = await Reel.findByIdAndDelete(req.params.id);
  if (!r) throw new ApiError(404, 'Reel not found');
  await deleteImages([r.video?.public_id, r.poster?.public_id]);
  res.json({ message: 'Deleted' });
});
