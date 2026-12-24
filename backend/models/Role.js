import mongoose from 'mongoose';

// Team roles. Built-in roles (admin, manager, designer, tailor, measurer, delivery) can be renamed and
// recoloured; the owner can also add custom roles (e.g. "Embroidery karigar", "Fabric buyer").
// People with a custom role work like staff: they log in to "My tasks" and can be put on bookings.
export const BUILT_IN_ROLES = [
  { key: 'admin', label: 'Owner / Admin', color: '#16161a', description: 'Everything — including team logins, logo, SEO and settings.' },
  { key: 'manager', label: 'Manager', color: '#b4532a', description: 'Runs the shop and bookings: orders, products, customers, website pages. No team or settings.' },
  { key: 'designer', label: 'Designer', color: '#6d3fc0', description: 'Consultations and the design part of tailoring jobs. Sees only their own tasks.' },
  { key: 'tailor', label: 'Tailor / Karigar', color: '#2054c9', description: 'Lead tailor on bookings — stitching, trial and quality check.' },
  { key: 'measurer', label: 'Measurement & pickup', color: '#13795b', description: 'Visits customers to take measurements and pick up fabric.' },
  { key: 'delivery', label: 'Delivery', color: '#a15c07', description: 'Drops finished pieces at the customer’s door.' },
];

const roleSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, match: [/^[a-z0-9-]{2,30}$/, 'Invalid role key'] },
    label: { type: String, required: true, trim: true, maxlength: 40 },
    color: { type: String, default: '#77777f', match: [/^#[0-9a-f]{6}$/i, 'Colour must be like #b4532a'] },
    description: { type: String, trim: true, maxlength: 200 },
    builtIn: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/** All roles: built-ins (with any saved renames/colours) + custom ones. */
roleSchema.statics.all = async function all() {
  const saved = await this.find().lean();
  const built = BUILT_IN_ROLES.map((r) => ({ ...r, builtIn: true, ...(saved.find((s) => s.key === r.key) || {}), key: r.key }));
  return [...built, ...saved.filter((s) => !BUILT_IN_ROLES.some((b) => b.key === s.key))];
};

roleSchema.statics.isValid = async function isValid(key) {
  if (BUILT_IN_ROLES.some((r) => r.key === key)) return true;
  return Boolean(await this.exists({ key }));
};

export default mongoose.model('Role', roleSchema);
