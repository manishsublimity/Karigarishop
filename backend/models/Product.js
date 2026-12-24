import mongoose from 'mongoose';
import slugify from 'slugify';

export const CATEGORIES = ['Men', 'Women', 'Kids', 'Accessories'];
// Collections / occasions a piece belongs to (a product can be in several)
export const STYLES = ['Ethnic', 'Indo-Western', 'Western', 'Formal', 'Casual', 'Festive', 'Wedding', 'Party'];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size', 'Custom'];

const imageSchema = new mongoose.Schema({ url: { type: String, required: true }, public_id: { type: String, required: true } }, { _id: false });

const sizeStockSchema = new mongoose.Schema(
  {
    size: { type: String, enum: SIZES, required: true },
    stock: { type: Number, default: 0, min: [0, 'Stock cannot be negative'] },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true },
    slug: { type: String, unique: true, index: true },
    description: { type: String, default: '' },
    price: { type: Number, required: [true, 'Price is required'], min: 0 },
    mrp: { type: Number, min: 0 }, // original price, shown struck-through when > price
    category: { type: String, required: [true, 'Choose a category'], trim: true, index: true }, // a top-level Category name
    subCategory: { type: String, trim: true }, // e.g. "3 Piece Suit", "Kurta", "Sherwani"
    fabric: { type: String, trim: true },
    color: { type: String, trim: true },
    images: { type: [imageSchema], validate: [(v) => v.length > 0, 'At least one image is required'] },
    sizes: { type: [sizeStockSchema], default: [] },
    // Product videos: uploaded files (Cloudinary/local) or YouTube links
    videos: {
      type: [new mongoose.Schema({ url: { type: String, required: true }, public_id: String, kind: { type: String, enum: ['file', 'youtube'], default: 'file' } }, { _id: false })],
      default: [],
      validate: [(v) => v.length <= 4, 'Maximum 4 videos per product'],
    },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    sold: { type: Number, default: 0 },
    styles: { type: [{ type: String, enum: STYLES }], default: [] },
    isFeatured: { type: Boolean, default: false }, // "Most popular" / hero runway
    isNewArrival: { type: Boolean, default: false },
    isViral: { type: Boolean, default: false }, // "Trending / viral" — seen on reels
    // Studio shot on a plain white background → shown as a "cut-out" figure on the home page runway
    onRunway: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    sku: { type: String, trim: true, maxlength: 40 },
    // per-product search settings (blank = generated from name / description)
    seo: { type: new mongoose.Schema({ title: String, description: String, keywords: String }, { _id: false }), default: () => ({}) },
    rating: { type: Number, default: 0 }, // average of approved reviews
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

productSchema.virtual('totalStock').get(function totalStock() {
  return (this.sizes || []).reduce((sum, s) => sum + (s.stock || 0), 0);
});

productSchema.index({ name: 'text', description: 'text', subCategory: 'text' });

productSchema.pre('save', async function makeSlug(next) {
  if (!this.isModified('name') && this.slug) return next();
  const base = slugify(this.name, { lower: true, strict: true });
  let slug = base;
  let i = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await mongoose.models.Product.exists({ slug, _id: { $ne: this._id } })) slug = `${base}-${i++}`;
  this.slug = slug;
  next();
});

export default mongoose.model('Product', productSchema);
