import fs from 'node:fs/promises';
import path from 'node:path';
import Product from '../models/Product.js';
import Content from '../models/Content.js';
import Testimonial from '../models/Testimonial.js';
import Reel from '../models/Reel.js';
import Category from '../models/Category.js';
import Setting from '../models/Setting.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import cloudinary, { UPLOAD_DIR, isCloudinaryConfigured, deleteImages } from '../config/cloudinary.js';

// Media library: every photo / video the site uses, where it's used, and the uploaded files nothing uses any more.
const VIDEO = /\.(mp4|webm|mov)(\?|$)/i;
const kindOf = (url) => (VIDEO.test(url) || /\/video\/upload\//.test(url) ? 'video' : 'image');

/** Walk any value and collect string URLs that look like media. */
function collect(value, where, out) {
  if (!value) return;
  if (typeof value === 'string') {
    if (/^(https?:\/\/|\/uploads\/)/.test(value) && /\.(jpe?g|png|webp|avif|gif|svg|mp4|webm|mov)(\?|$)|\/uploads\/|res\.cloudinary\.com|images\.pexels|videos\.pexels/i.test(value)) {
      (out[value] ||= new Set()).add(where);
    }
    return;
  }
  if (Array.isArray(value)) value.forEach((v) => collect(v, where, out));
  else if (typeof value === 'object') Object.values(value).forEach((v) => collect(v, where, out));
}

async function usage() {
  const out = {};
  const [products, contents, testimonials, reels, cats, s] = await Promise.all([
    Product.find({}, 'name images videos').lean(), Content.find({}, 'key data seo').lean(), Testimonial.find({}, 'name photo video').lean(),
    Reel.find({}, 'title poster video').lean(), Category.find({}, 'name image').lean(), Setting.get(),
  ]);
  products.forEach((p) => collect([p.images, p.videos], `Product · ${p.name}`, out));
  contents.forEach((c) => collect([c.data, c.seo], `Page · ${c.key}`, out));
  testimonials.forEach((t) => collect([t.photo, t.video], `Testimonial · ${t.name}`, out));
  reels.forEach((r) => collect([r.poster, r.video], `Reel · ${r.title}`, out));
  cats.forEach((c) => collect(c.image, `Category · ${c.name}`, out));
  collect([s.brand, s.seo?.shareImage], 'Logo & brand / SEO', out);
  return out;
}

// GET /api/admin/media/library
export const library = asyncHandler(async (req, res) => {
  const used = await usage();
  const items = new Map();
  // files uploaded to this server
  const files = await fs.readdir(UPLOAD_DIR).catch(() => []);
  await Promise.all(files.map(async (name) => {
    const st = await fs.stat(path.join(UPLOAD_DIR, name)).catch(() => null);
    if (!st?.isFile()) return;
    const url = `/uploads/${name}`;
    items.set(url, { url, public_id: `local:${name}`, kind: kindOf(name), size: st.size, at: st.mtime, source: 'uploaded', deletable: true });
  }));
  // files on Cloudinary (when configured)
  if (isCloudinaryConfigured()) {
    const folder = (process.env.CLOUDINARY_FOLDER || 'karigari/products').split('/')[0];
    for (const type of ['image', 'video']) {
      // eslint-disable-next-line no-await-in-loop
      const r = await cloudinary.api.resources({ type: 'upload', prefix: folder, resource_type: type, max_results: 500 }).catch(() => ({ resources: [] }));
      r.resources.forEach((x) => items.set(x.secure_url, { url: x.secure_url, public_id: type === 'video' ? `cv:${x.public_id}` : x.public_id, kind: type, size: x.bytes, at: x.created_at, source: 'uploaded', deletable: true }));
    }
  }
  // linked from elsewhere (stock photos, reference images…)
  Object.keys(used).forEach((url) => { if (!items.has(url)) items.set(url, { url, kind: kindOf(url), source: 'linked', deletable: false }); });
  const list = [...items.values()].map((m) => ({ ...m, usedIn: [...(used[m.url] || [])] })).sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
  res.json(list);
});

// POST /api/admin/media/delete  { items: [{ url, public_id }], force }
export const deleteFiles = asyncHandler(async (req, res) => {
  const list = Array.isArray(req.body.items) ? req.body.items : [];
  if (!list.length) throw new ApiError(400, 'Select files to delete');
  const used = await usage();
  const inUse = list.filter((m) => used[m.url]);
  if (inUse.length && !req.body.force) throw new ApiError(400, `${inUse.length} of these are used on the site. Remove them there first, or confirm to delete anyway.`);
  const ids = list.map((m) => m.public_id).filter((id) => id && !/^(url|seed|yt):/.test(id));
  await deleteImages(ids);
  res.json({ message: `${ids.length} file${ids.length === 1 ? '' : 's'} deleted` });
});
