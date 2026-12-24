import mongoose from 'mongoose';
import slugify from 'slugify';

// Shop categories, managed in Admin → Products → Categories.
// Top level (parent = null) is what a product's `category` holds (Men, Women…);
// children are the product types inside it (Kurta, Lehenga…) — a product's `subCategory`.
const seoSchema = new mongoose.Schema({ title: String, description: String, keywords: String }, { _id: false });

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Category name is required'], trim: true, maxlength: 60 },
    slug: { type: String, index: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    description: { type: String, trim: true, maxlength: 400 },
    image: { url: String, public_id: String },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    showInMenu: { type: Boolean, default: true }, // shown in the header menu (main: its own item · sub: inside the dropdown)
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true }
);

categorySchema.index({ parent: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

categorySchema.pre('save', function makeSlug(next) {
  if (this.isModified('name') || !this.slug) this.slug = slugify(this.name, { lower: true, strict: true });
  next();
});

export const DEFAULT_TOP = ['Men', 'Women', 'Kids', 'Accessories'];

/** First run: create the four starter categories and a child for every product type already in use. */
categorySchema.statics.ensureSeeded = async function ensureSeeded() {
  const Product = mongoose.model('Product');
  const used = await Product.aggregate([{ $group: { _id: { c: '$category', s: '$subCategory' } } }]);
  const fresh = !(await this.exists({}));
  const names = [...new Set([...(fresh ? DEFAULT_TOP : []), ...used.map((u) => u._id.c).filter(Boolean)])];
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const all = await this.find().lean();
  for (const name of names) {
    let top = all.find((c) => !c.parent && same(c.name, name));
    if (!top) {
      // eslint-disable-next-line no-await-in-loop
      top = (await this.create({ name, order: all.filter((c) => !c.parent).length })).toObject();
      all.push(top);
    }
    const have = all.filter((c) => String(c.parent) === String(top._id));
    const subs = [...new Set(used.filter((u) => u._id.c === name && u._id.s).map((u) => u._id.s))].filter((sub) => !have.some((h) => same(h.name, sub))).sort();
    // eslint-disable-next-line no-await-in-loop
    if (subs.length) await this.insertMany(subs.map((sub, j) => ({ name: sub, parent: top._id, order: have.length + j, slug: slugify(sub, { lower: true, strict: true }) })));
  }
};

export default mongoose.model('Category', categorySchema);
