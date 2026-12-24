import Content from '../models/Content.js';
import Setting from '../models/Setting.js';
import Product from '../models/Product.js';
import { siteUrl } from '../utils/site.js';
import { ALL, merge } from '../../frontend/src/lib/cms.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { uploadMany, deleteImages } from '../config/cloudinary.js';

const KEY = /^[a-z0-9-]{2,40}$/;
const MAX_BYTES = 200 * 1024; // a page's content is text + links to images; keep documents small

// GET /api/content/:key  (public) → { data, seo }
export const getContent = asyncHandler(async (req, res) => {
  if (!KEY.test(req.params.key)) throw new ApiError(400, 'Invalid page');
  const doc = await Content.findOne({ key: req.params.key }).lean();
  res.json({ key: req.params.key, data: doc?.data || {}, seo: doc?.seo || {}, updatedAt: doc?.updatedAt || null });
});

// GET /api/admin/content  → which pages have been edited (for the Pages list)
export const listContent = asyncHandler(async (req, res) => {
  const docs = await Content.find({}, 'key updatedAt updatedBy seo').lean();
  res.json(docs);
});

// PUT /api/admin/content/:key  { data, seo }
export const saveContent = asyncHandler(async (req, res) => {
  const { key } = req.params;
  if (!KEY.test(key)) throw new ApiError(400, 'Invalid page');
  const { data, seo } = req.body;
  if (data !== undefined && (typeof data !== 'object' || Array.isArray(data))) throw new ApiError(400, 'Content must be an object');
  if (data && Buffer.byteLength(JSON.stringify(data)) > MAX_BYTES) throw new ApiError(400, 'This page has too much content to save at once');
  const update = { updatedBy: req.user.name };
  if (data !== undefined) update.data = data;
  if (seo !== undefined) {
    update.seo = {
      title: String(seo.title || '').slice(0, 120),
      description: String(seo.description || '').slice(0, 320),
      keywords: String(seo.keywords || '').slice(0, 400),
      image: String(seo.image || ''),
      noindex: Boolean(seo.noindex),
      nofollow: Boolean(seo.nofollow),
      nosnippet: Boolean(seo.nosnippet),
      noarchive: Boolean(seo.noarchive),
      noimageindex: Boolean(seo.noimageindex),
    };
  }
  const doc = await Content.findOneAndUpdate({ key }, { $set: update }, { new: true, upsert: true, setDefaultsOnInsert: true });
  res.json(doc);
});

// DELETE /api/admin/content/:key  → back to the built-in default content
export const resetContent = asyncHandler(async (req, res) => {
  await Content.deleteOne({ key: req.params.key });
  res.json({ message: 'Restored to default content' });
});

// POST /api/admin/media  (multipart "file": one image or video) → { url, public_id, kind }
export const uploadMedia = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) throw new ApiError(400, 'Choose a file to upload');
  const [saved] = await uploadMany([file], { sub: 'site' });
  res.status(201).json({ ...saved, kind: file.mimetype.startsWith('video/') ? 'video' : 'image', name: file.originalname });
});

// DELETE /api/admin/media  { public_id }  — remove a file that was replaced
export const deleteMedia = asyncHandler(async (req, res) => {
  const id = String(req.body.public_id || '');
  if (id) await deleteImages([id]);
  res.json({ ok: true });
});

/* ------------------------------ SEO files ------------------------------ */

const PRIVATE_PATHS = ['/admin', '/account', '/orders', '/checkout', '/cart', '/wishlist'];
// Assistants that answer questions and cite pages (search + when a person asks), then the ones that collect training data.
const AI_BOTS = ['OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Amazonbot', 'meta-externalagent', 'CCBot'];

// GET /robots.txt
export const robots = asyncHandler(async (req, res) => {
  const s = await Setting.get();
  const rules = ['Allow: /', ...PRIVATE_PATHS.map((p) => `Disallow: ${p}`)];
  const bots = AI_BOTS.map((b) => `User-agent: ${b}`);
  const lines = [
    'User-agent: *', ...rules, '',
    // a bot that has its own group ignores the "*" one, so the private pages are repeated for it
    ...(s.seo?.allowAiBots === false ? ['# AI assistants are not allowed to read the store', ...bots, 'Disallow: /'] : ['# AI assistants & answer engines are welcome to read and cite the store', ...bots, ...rules]),
    '', ...(s.seo?.robotsExtra ? [s.seo.robotsExtra, ''] : []),
    `Sitemap: ${siteUrl(req)}/sitemap.xml`, '',
  ];
  res.type('text/plain').send(lines.join('\n'));
});

// GET /llms.txt — a plain summary for AI assistants (GEO): who we are, what we sell, how it works, answers
export const llms = asyncHandler(async (req, res) => {
  const site = siteUrl(req);
  const [s, saved, groups] = await Promise.all([
    Setting.get(),
    Content.find({ key: { $in: ['home', 'faq'] } }).lean(),
    Product.aggregate([{ $match: { isActive: true } }, { $group: { _id: { c: '$category', t: '$subCategory' }, n: { $sum: 1 }, min: { $min: '$price' }, max: { $max: '$price' } } }, { $sort: { '_id.c': 1, n: -1 } }]),
  ]);
  const text = (key) => merge(ALL[key].defaults, saved.find((d) => d.key === key)?.data);
  const plain = (t = '') => String(t).replace(/\*\*?([^*]+)\*\*?/g, '$1').replace(/\]\(\//g, `](${site}/`).replace(/\s+/g, ' ').trim();
  const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
  const name = s.brand?.name || 'Karigari';
  const areas = s.pincodes.filter((p) => p.active).map((p) => `${p.area || ''} (${p.pincode})`.trim()).join(', ');
  const cats = [...new Set(groups.map((g) => g._id.c))];
  const lines = [
    `# ${name}`, '',
    `> ${s.seo?.defaultDescription || ''}`, '',
    ...(s.seo?.aiSummary ? [s.seo.aiSummary, ''] : []),
    '## Contact',
    `- Phone: ${s.phone}`, `- WhatsApp: +${s.whatsapp}`, `- Email: ${s.email}`,
    `- City: ${s.city}, Rajasthan, India${s.seo?.address ? ` — ${s.seo.address}` : ''}`,
    ...(areas ? [`- Home visits in: ${areas}`] : []), '',
    '## How doorstep tailoring works',
    ...(text('home').how.steps || []).map((x, i) => `${i + 1}. ${x.title}: ${x.text}`), '',
    '## Ready-to-wear',
    ...cats.map((c) => { const g = groups.filter((x) => x._id.c === c); return `- [${c}](${site}/shop?category=${encodeURIComponent(c)}): ${g.reduce((n, x) => n + x.n, 0)} pieces, ${inr(Math.min(...g.map((x) => x.min)))} to ${inr(Math.max(...g.map((x) => x.max)))} — ${g.map((x) => x._id.t).filter(Boolean).slice(0, 12).join(', ')}`; }), '',
    '## Key pages',
    `- [Book a tailor](${site}/book): doorstep measurement, fabric pickup, stitching and delivery`,
    `- [Consult a designer](${site}/consult): advice by phone, WhatsApp, video or studio visit`,
    `- [About](${site}/about)`, `- [FAQ](${site}/faq)`, `- [Contact](${site}/contact)`,
    `- [Shipping policy](${site}/shipping-policy)`, `- [Returns & exchanges](${site}/return-policy)`, `- [Sitemap](${site}/sitemap.xml)`, '',
    '## Questions & answers',
    ...(text('faq').groups || []).flatMap((g) => (g.items || []).filter((i) => i.q && i.a).map((i) => `- **${i.q}** ${plain(i.a)}`)), '',
  ];
  res.type('text/plain').send(lines.join('\n'));
});
