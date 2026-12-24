import mongoose from 'mongoose';

// One document (key "site") holding store settings the owner edits from the admin panel.
const pincodeSchema = new mongoose.Schema(
  {
    pincode: { type: String, required: true, match: [/^\d{6}$/, 'Pincode must be 6 digits'] },
    area: { type: String, trim: true, maxlength: 80 },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'site', unique: true },
    city: { type: String, default: 'Jaipur', trim: true },
    pincodes: { type: [pincodeSchema], default: [] },
    whatsapp: { type: String, default: '919309392660', match: [/^\d{10,15}$/, 'WhatsApp number: digits only with country code'] },
    phone: { type: String, default: '+91 93093 92660' },
    email: { type: String, default: 'karigarishop@gmail.com' },
    timeSlots: { type: [String], default: ['10:00 – 11:30 AM', '11:30 AM – 1:00 PM', '1:00 – 2:30 PM', '2:30 – 4:00 PM', '4:00 – 5:30 PM', '5:30 – 7:00 PM'] },
    minLeadDays: { type: Number, default: 0, min: 0, max: 14 }, // earliest booking = today + minLeadDays

    // Branding — Admin → Settings → Logo & brand
    brand: {
      name: { type: String, default: 'Karigari', trim: true, maxlength: 40 },
      tagline: { type: String, default: 'Ready-to-wear & doorstep tailoring', trim: true, maxlength: 120 },
      logo: { url: String, public_id: String }, // empty = the built-in "K" monogram
      logoHeight: { type: Number, default: 36, min: 20, max: 80 },
      showName: { type: Boolean, default: true }, // name text next to the logo
      favicon: { url: String, public_id: String },
    },

    // Product options the owner can extend — Admin → Products → Colours & fabrics
    colors: { type: [new mongoose.Schema({ name: { type: String, trim: true, required: true }, hex: { type: String, default: '#cccccc' } }, { _id: false })], default: undefined },
    fabrics: { type: [String], default: undefined },

    // Search & marketing — Admin → Settings → SEO & marketing
    seo: {
      titleSuffix: { type: String, default: ' — Karigari', maxlength: 60 },
      defaultTitle: { type: String, default: 'Karigari — Ready-to-Wear & Doorstep Tailoring in Jaipur', maxlength: 120 },
      defaultDescription: { type: String, default: 'Shop men’s, women’s and kids’ clothing, or book a tailor at home in Jaipur — measured at your door, stitched by karigars, delivered back to you.', maxlength: 320 },
      keywords: { type: String, default: 'tailor in Jaipur, doorstep tailoring, custom stitching, ethnic wear Jaipur, lehenga, sherwani, blouse stitching', maxlength: 600 },
      shareImage: String,
      googleVerification: String, // Search Console "content" value
      bingVerification: String,
      gaId: String, // Google Analytics 4 — G-XXXXXXX
      gtmId: String, // Google Tag Manager — GTM-XXXXXX
      googleAdsId: String, // AW-XXXXXXXXX
      metaPixelId: String, // Facebook / Instagram ads
      businessType: { type: String, default: 'ClothingStore' },
      address: { type: String, default: '' },
      openingHours: { type: String, default: '' }, // e.g. "Mo-Sa 10:00-20:00"
      sameAs: { type: [String], default: [] }, // social profile links (Instagram, YouTube…)
      aiSummary: { type: String, default: '', maxlength: 2000 }, // what AI assistants should know (llms.txt)
      robotsExtra: { type: String, default: '', maxlength: 1000 },
      autoSeo: { type: Boolean, default: true }, // write titles & descriptions automatically where none are set
      allowAiBots: { type: Boolean, default: true }, // let AI assistants (ChatGPT, Claude, Perplexity…) read the site
    },
  },
  { timestamps: true }
);

// Starter pincodes — the owner should review these in Admin → Service areas.
const DEFAULT_PINCODES = [
  { pincode: '302001', area: 'C-Scheme / MI Road' },
  { pincode: '302004', area: 'Raja Park / Jawahar Nagar' },
  { pincode: '302017', area: 'Malviya Nagar' },
  { pincode: '302020', area: 'Mansarovar' },
  { pincode: '302021', area: 'Vaishali Nagar' },
];

const DEFAULT_COLORS = [
  { name: 'Black', hex: '#111111' }, { name: 'White', hex: '#ffffff' }, { name: 'Ivory', hex: '#f4efe2' }, { name: 'Beige', hex: '#d8c3a0' },
  { name: 'Red', hex: '#c0262d' }, { name: 'Maroon', hex: '#6d1a24' }, { name: 'Pink', hex: '#e48aa6' }, { name: 'Orange', hex: '#e8792b' },
  { name: 'Yellow', hex: '#f0c83c' }, { name: 'Gold', hex: '#c9a14a' }, { name: 'Green', hex: '#2f8a4c' }, { name: 'Olive', hex: '#6b6b2c' },
  { name: 'Blue', hex: '#2a5cc4' }, { name: 'Navy', hex: '#1d2a4d' }, { name: 'Purple', hex: '#6d3a99' }, { name: 'Grey', hex: '#8a8a8a' },
  { name: 'Brown', hex: '#6e4a2e' }, { name: 'Multicolour', hex: 'linear-gradient(135deg,#e8792b,#c0262d,#2a5cc4,#2f8a4c)' },
];
const DEFAULT_FABRICS = ['Cotton', 'Silk', 'Linen', 'Georgette', 'Chiffon', 'Velvet', 'Crepe', 'Rayon', 'Brocade', 'Net', 'Organza', 'Wool blend', 'Polyester', 'Denim'];

settingSchema.statics.get =async function getSettings() {
  let doc = await this.findOne({ key: 'site' });
  if (!doc) doc = await this.create({ key: 'site', pincodes: DEFAULT_PINCODES });
  if (!doc.colors || !doc.fabrics) {
    // first run: start the option lists from what products already use
    const Product = mongoose.model('Product');
    const [colors, fabrics] = await Promise.all([Product.distinct('color'), Product.distinct('fabric')]);
    if (!doc.colors) doc.colors = [...new Set([...DEFAULT_COLORS.map((c) => c.name), ...colors.filter(Boolean)])].map((name) => DEFAULT_COLORS.find((c) => c.name.toLowerCase() === name.toLowerCase()) || { name, hex: '#cccccc' });
    if (!doc.fabrics) doc.fabrics = [...new Set([...DEFAULT_FABRICS, ...fabrics.filter(Boolean)])];
    await doc.save();
  }
  return doc;
};

export default mongoose.model('Setting', settingSchema);
