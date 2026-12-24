import mongoose from 'mongoose';

// SEO → Redirects: send an old address to a new one (e.g. after renaming a product or page).
const redirectSchema = new mongoose.Schema(
  {
    from: { type: String, required: true, trim: true, unique: true, match: [/^\/[^\s]*$/, 'The old address must start with /'] },
    to: { type: String, required: true, trim: true, match: [/^(\/|https?:\/\/)[^\s]*$/, 'The new address must start with / or https://'] },
    type: { type: Number, enum: [301, 302], default: 301 }, // 301 = moved for good, 302 = temporary
    active: { type: Boolean, default: true },
    hits: { type: Number, default: 0 },
    note: { type: String, trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

export default mongoose.model('Redirect', redirectSchema);
