import Content from '../models/Content.js';
import Setting from '../models/Setting.js';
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

const siteUrl = () => (process.env.SITE_URL || process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

// GET /robots.txt
export const robots = asyncHandler(async (req, res) => {
  const s = await Setting.get();
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /account',
    'Disallow: /checkout',
    'Disallow: /cart',
    '',
    ...(s.seo?.allowAiBots === false
      ? ['# AI assistants are not allowed to read the store', ...['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'CCBot'].flatMap((b) => [`User-agent: ${b}`, 'Disallow: /'])]
      : ['# AI assistants & answer engines are welcome to read and cite the store', 'User-agent: GPTBot', 'Allow: /', 'User-agent: ClaudeBot', 'Allow: /', 'User-agent: PerplexityBot', 'Allow: /', 'User-agent: Google-Extended', 'Allow: /']),
    '',
    s.seo?.robotsExtra || '',
    `Sitemap: ${siteUrl()}/sitemap.xml`,
  ];
  res.type('text/plain').send(lines.join('\n'));
});

// GET /llms.txt — a plain summary for AI assistants (GEO)
export const llms = asyncHandler(async (req, res) => {
  const s = await Setting.get();
  const name = s.brand?.name || 'Karigari';
  const areas = s.pincodes.filter((p) => p.active).map((p) => `${p.area || ''} (${p.pincode})`.trim()).join(', ');
  const text = [
    `# ${name}`,
    '',
    `> ${s.seo?.defaultDescription || ''}`,
    '',
    s.seo?.aiSummary || '',
    '',
    '## Contact',
    `- Phone: ${s.phone}`,
    `- WhatsApp: +${s.whatsapp}`,
    `- Email: ${s.email}`,
    `- City: ${s.city}${s.seo?.address ? ` — ${s.seo.address}` : ''}`,
    areas ? `- Home visits in: ${areas}` : '',
    '',
    '## Key pages',
    `- [Shop](${siteUrl()}/shop): ready-to-wear for men, women and kids`,
    `- [Book a tailor](${siteUrl()}/book): doorstep measurement, fabric pickup, stitching and delivery`,
    `- [Consult a designer](${siteUrl()}/consult)`,
    `- [Track a booking](${siteUrl()}/track)`,
    `- [FAQ](${siteUrl()}/faq)`,
    `- [Shipping](${siteUrl()}/shipping-policy) · [Returns](${siteUrl()}/return-policy) · [Contact](${siteUrl()}/contact)`,
    `- [Sitemap](${siteUrl()}/sitemap.xml)`,
  ].filter((l) => l !== null).join('\n');
  res.type('text/plain').send(text);
});
