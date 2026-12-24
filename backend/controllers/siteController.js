import Setting from '../models/Setting.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

/** Public view of settings — what the storefront needs (no internal fields). */
export const publicSettings = (s) => ({
  city: s.city,
  areas: s.pincodes.filter((p) => p.active).map((p) => ({ pincode: p.pincode, area: p.area })),
  whatsapp: s.whatsapp,
  phone: s.phone,
  email: s.email,
  timeSlots: s.timeSlots,
  minLeadDays: s.minLeadDays,
  brand: s.brand,
  seo: {
    titleSuffix: s.seo?.titleSuffix, defaultTitle: s.seo?.defaultTitle, defaultDescription: s.seo?.defaultDescription, keywords: s.seo?.keywords,
    shareImage: s.seo?.shareImage, googleVerification: s.seo?.googleVerification, bingVerification: s.seo?.bingVerification,
    gaId: s.seo?.gaId, gtmId: s.seo?.gtmId, googleAdsId: s.seo?.googleAdsId, metaPixelId: s.seo?.metaPixelId,
    businessType: s.seo?.businessType, autoSeo: s.seo?.autoSeo !== false, address: s.seo?.address, openingHours: s.seo?.openingHours, sameAs: s.seo?.sameAs || [],
  },
});

// GET /api/site
export const getSite = asyncHandler(async (req, res) => {
  res.json(publicSettings(await Setting.get()));
});

// GET /api/site/pincode/:pin  → { serviceable, area }
export const checkPincode = asyncHandler(async (req, res) => {
  const pin = String(req.params.pin || '').trim();
  if (!/^\d{6}$/.test(pin)) throw new ApiError(400, 'Enter a 6-digit pincode');
  const s = await Setting.get();
  const hit = s.pincodes.find((p) => p.pincode === pin && p.active);
  res.json({ pincode: pin, serviceable: Boolean(hit), area: hit?.area || null, city: s.city });
});

// GET /api/admin/settings
export const getSettings = asyncHandler(async (req, res) => {
  res.json(await Setting.get());
});

// PUT /api/admin/settings  { city, pincodes:[{pincode,area,active}], whatsapp, phone, email, timeSlots:[], minLeadDays }
export const updateSettings = asyncHandler(async (req, res) => {
  const s = await Setting.get();
  const { city, pincodes, whatsapp, phone, email, timeSlots, minLeadDays, brand, seo, colors, fabrics } = req.body;
  const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
  const id = (v, rx) => { const x = str(v, 40); if (x && !rx.test(x)) throw new ApiError(400, `Check this ID: ${x}`); return x; };
  if (brand) {
    const b = s.brand || {};
    if (brand.name !== undefined) { if (!str(brand.name)) throw new ApiError(400, 'Store name is required'); b.name = str(brand.name, 40); }
    if (brand.tagline !== undefined) b.tagline = str(brand.tagline, 120);
    if (brand.logo !== undefined) b.logo = brand.logo?.url ? { url: str(brand.logo.url, 600), public_id: str(brand.logo.public_id, 200) } : {};
    if (brand.favicon !== undefined) b.favicon = brand.favicon?.url ? { url: str(brand.favicon.url, 600), public_id: str(brand.favicon.public_id, 200) } : {};
    if (brand.logoHeight !== undefined) b.logoHeight = Math.max(20, Math.min(80, parseInt(brand.logoHeight, 10) || 36));
    if (brand.showName !== undefined) b.showName = Boolean(brand.showName);
    s.brand = b;
  }
  if (seo) {
    const o = s.seo || {};
    ['titleSuffix', 'defaultTitle', 'businessType', 'openingHours', 'googleVerification', 'bingVerification'].forEach((k) => { if (seo[k] !== undefined) o[k] = str(seo[k], 160); });
    ['defaultDescription', 'address'].forEach((k) => { if (seo[k] !== undefined) o[k] = str(seo[k], 320); });
    ['keywords'].forEach((k) => { if (seo[k] !== undefined) o[k] = str(seo[k], 600); });
    ['aiSummary'].forEach((k) => { if (seo[k] !== undefined) o[k] = str(seo[k], 2000); });
    if (seo.robotsExtra !== undefined) o.robotsExtra = str(seo.robotsExtra, 1000);
    if (seo.autoSeo !== undefined) o.autoSeo = Boolean(seo.autoSeo);
    if (seo.allowAiBots !== undefined) o.allowAiBots = Boolean(seo.allowAiBots);
    if (seo.shareImage !== undefined) o.shareImage = str(seo.shareImage, 600);
    if (seo.gaId !== undefined) o.gaId = id(seo.gaId, /^G-[A-Z0-9]+$/i);
    if (seo.gtmId !== undefined) o.gtmId = id(seo.gtmId, /^GTM-[A-Z0-9]+$/i);
    if (seo.googleAdsId !== undefined) o.googleAdsId = id(seo.googleAdsId, /^AW-\d+$/i);
    if (seo.metaPixelId !== undefined) o.metaPixelId = id(seo.metaPixelId, /^\d{6,20}$/);
    if (Array.isArray(seo.sameAs)) o.sameAs = seo.sameAs.map((u) => str(u, 300)).filter((u) => /^https?:\/\//.test(u));
    s.seo = o;
  }
  if (Array.isArray(colors)) {
    const seen = new Set();
    s.colors = colors.map((c) => ({ name: str(c.name, 40), hex: str(c.hex, 120) || '#cccccc' })).filter((c) => c.name && !seen.has(c.name.toLowerCase()) && seen.add(c.name.toLowerCase()));
  }
  if (Array.isArray(fabrics)) s.fabrics = [...new Set(fabrics.map((x) => str(x, 40)).filter(Boolean))];
  if (city !== undefined) s.city = String(city).trim();
  if (Array.isArray(pincodes)) {
    const seen = new Set();
    s.pincodes = pincodes.map((p) => {
      const pin = String(p.pincode || '').trim();
      if (!/^\d{6}$/.test(pin)) throw new ApiError(400, `Invalid pincode: ${p.pincode}`);
      if (seen.has(pin)) throw new ApiError(400, `Duplicate pincode: ${pin}`);
      seen.add(pin);
      return { pincode: pin, area: String(p.area || '').trim(), active: p.active !== false };
    });
  }
  if (whatsapp !== undefined) s.whatsapp = String(whatsapp).replace(/\D/g, '');
  if (phone !== undefined) s.phone = String(phone).trim();
  if (email !== undefined) s.email = String(email).trim();
  if (Array.isArray(timeSlots)) s.timeSlots = timeSlots.map((t) => String(t).trim()).filter(Boolean);
  if (minLeadDays !== undefined) s.minLeadDays = Math.max(0, Math.min(14, parseInt(minLeadDays, 10) || 0));
  await s.save();
  res.json(s);
});
