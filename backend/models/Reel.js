import mongoose from 'mongoose';

// Short vertical videos for the "Viral on reels" section — styling clips, customer reels,
// celebrities / influencers wearing Karigari pieces. Each reel can link to the product being worn.
const reelSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    handle: { type: String, trim: true, maxlength: 60 }, // e.g. "@karigari.jaipur" or the creator's handle
    badge: { type: String, trim: true, maxlength: 30 }, // e.g. "Celebrity", "Trending", "Customer"
    tags: { type: [String], default: [] }, // e.g. "Wedding", a celebrity's name — filter chips on the home page
    video: {
      url: { type: String, required: true },
      public_id: String,
      kind: { type: String, enum: ['file', 'youtube', 'instagram'], default: 'file' },
    },
    poster: { url: String, public_id: String },
    link: { type: String, trim: true }, // original post (Instagram / YouTube) — optional
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Reel', reelSchema);
