import mongoose from 'mongoose';

// Editable website content, one document per page or block:
//   home, about, contact, faq, shipping-policy, return-policy, cancellation-policy, privacy-policy, terms,
//   book, consult, testimonials, shop, header, footer …
// `data` holds only what the owner changed — the storefront fills everything else from its defaults,
// so a page keeps working even before anything is edited. `seo` holds that page's search settings.
const seoSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 320 },
    keywords: { type: String, trim: true, maxlength: 400 },
    image: { type: String, trim: true }, // social share image
    noindex: { type: Boolean, default: false }, // keep the page out of search results
    nofollow: { type: Boolean, default: false }, // don't follow the links on this page
    nosnippet: { type: Boolean, default: false }, // show the page, but no text preview / AI summary of its content
    noarchive: { type: Boolean, default: false }, // no cached copy
    noimageindex: { type: Boolean, default: false }, // don't show this page's images in image search
  },
  { _id: false }
);

const contentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, match: [/^[a-z0-9-]{2,40}$/, 'Invalid content key'] },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    seo: { type: seoSchema, default: () => ({}) },
    updatedBy: String,
  },
  { timestamps: true, minimize: false }
);

export default mongoose.model('Content', contentSchema);
