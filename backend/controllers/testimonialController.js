import Testimonial from '../models/Testimonial.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { uploadMany, deleteImages, youtubeId } from '../config/cloudinary.js';

// GET /api/testimonials (public: active only)
export const publicTestimonials = asyncHandler(async (req, res) => {
  // Demo (sample) reviews are never served by the live site — only real ones.
  const filter = { active: true };
  if (process.env.NODE_ENV === 'production') filter.isSample = { $ne: true };
  res.json(await Testimonial.find(filter).sort({ updatedAt: -1 }).limit(60));
});

// GET /api/admin/testimonials
export const listTestimonials = asyncHandler(async (req, res) => {
  res.json(await Testimonial.find().sort({ updatedAt: -1 }));
});

/** Build fields from a multipart body + optional photo/video files. */
async function applyBody(t, req) {
  const b = req.body;
  ['name', 'location', 'text'].forEach((k) => {
    if (b[k] !== undefined) t[k] = String(b[k]).trim();
  });
  if (b.rating !== undefined) t.rating = Math.min(5, Math.max(1, parseInt(b.rating, 10) || 5));
  if (b.type !== undefined) t.type = b.type === 'video' ? 'video' : 'text';
  if (b.active !== undefined) t.active = b.active === true || b.active === 'true';
  if (b.order !== undefined) t.order = parseInt(b.order, 10) || 0;

  const old = [];
  const photo = req.files?.photo?.[0];
  const video = req.files?.video?.[0];
  if (photo) {
    const [up] = await uploadMany([photo], { sub: 'testimonials' });
    if (t.photo?.public_id) old.push(t.photo.public_id);
    t.photo = { ...up, kind: 'image' };
  } else if (b.removePhoto === 'true' && t.photo) {
    old.push(t.photo.public_id);
    t.photo = undefined;
  }
  if (video) {
    const [up] = await uploadMany([video], { sub: 'testimonials' });
    if (t.video?.public_id) old.push(t.video.public_id);
    t.video = { ...up, kind: 'file' };
  } else if (b.videoUrl) {
    const id = youtubeId(b.videoUrl);
    if (!id) throw new ApiError(400, 'Paste a YouTube link (youtube.com/watch?v=… or youtu.be/…)');
    if (t.video?.public_id && !t.video.public_id.startsWith('yt:')) old.push(t.video.public_id);
    t.video = { url: `https://www.youtube.com/watch?v=${id}`, public_id: `yt:${id}`, kind: 'youtube' };
  }
  return old;
}

// POST /api/admin/testimonials (multipart)
export const createTestimonial = asyncHandler(async (req, res) => {
  const t = new Testimonial();
  await applyBody(t, req);
  await t.save();
  res.status(201).json(t);
});

// PUT /api/admin/testimonials/:id (multipart)
export const updateTestimonial = asyncHandler(async (req, res) => {
  const t = await Testimonial.findById(req.params.id);
  if (!t) throw new ApiError(404, 'Testimonial not found');
  const old = await applyBody(t, req);
  await t.save();
  await deleteImages(old);
  res.json(t);
});

// DELETE /api/admin/testimonials/:id
export const deleteTestimonial = asyncHandler(async (req, res) => {
  const t = await Testimonial.findByIdAndDelete(req.params.id);
  if (!t) throw new ApiError(404, 'Testimonial not found');
  await deleteImages([t.photo?.public_id, t.video?.public_id]);
  res.json({ message: 'Deleted' });
});

// POST /api/admin/testimonials/bulk-delete  { ids }
export const bulkDeleteTestimonials = asyncHandler(async (req, res) => {
  const ids = (req.body.ids || []).filter((id) => /^[a-f\d]{24}$/i.test(id));
  const list = await Testimonial.find({ _id: { $in: ids } });
  await Testimonial.deleteMany({ _id: { $in: ids } });
  await deleteImages(list.flatMap((t) => [t.video?.public_id, t.photo?.public_id]));
  res.json({ message: `${list.length} testimonial${list.length === 1 ? '' : 's'} deleted` });
});
