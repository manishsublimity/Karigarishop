import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { deleteImages } from '../config/cloudinary.js';

const clean = (v, max = 400) => (v === undefined ? undefined : String(v).trim().slice(0, max));
const media = (m) => (m && m.url ? { url: String(m.url), public_id: m.public_id ? String(m.public_id) : undefined } : { url: undefined, public_id: undefined });

/** Category tree: top level with their children, sorted by `order`. */
async function tree({ activeOnly = false, withCounts = false } = {}) {
  const all = await Category.find(activeOnly ? { active: true } : {}).sort({ order: 1, name: 1 }).lean();
  let counts = new Map();
  if (withCounts) {
    const rows = await Product.aggregate([{ $group: { _id: { c: '$category', s: '$subCategory' }, n: { $sum: 1 } } }]);
    counts = new Map(rows.map((r) => [`${r._id.c}|${r._id.s || ''}`, r.n]));
  }
  const top = all.filter((c) => !c.parent);
  return top.map((t) => {
    const children = all.filter((c) => String(c.parent) === String(t._id)).map((c) => ({ ...c, productCount: counts.get(`${t.name}|${c.name}`) || 0 }));
    const total = [...counts.entries()].filter(([k]) => k.startsWith(`${t.name}|`)).reduce((s, [, n]) => s + n, 0);
    return { ...t, children, productCount: total };
  });
}

// GET /api/categories  (public — shop filters, home page, menus)
export const publicCategories = asyncHandler(async (req, res) => {
  res.json(await tree({ activeOnly: true }));
});

// GET /api/admin/categories
export const adminCategories = asyncHandler(async (req, res) => {
  res.json(await tree({ withCounts: true }));
});

// POST /api/admin/categories  { name, parent?, description, image, active, showInMenu, seo }
export const createCategory = asyncHandler(async (req, res) => {
  const b = req.body;
  const name = clean(b.name, 60);
  if (!name) throw new ApiError(400, 'Category name is required');
  let parent = null;
  if (b.parent) {
    if (!mongoose.isValidObjectId(b.parent)) throw new ApiError(400, 'Invalid parent category');
    parent = await Category.findById(b.parent);
    if (!parent || parent.parent) throw new ApiError(400, 'Sub-categories can only be added under a main category');
  }
  if (await Category.exists({ parent: parent?._id || null, name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') })) {
    throw new ApiError(400, `"${name}" already exists here`);
  }
  const order = await Category.countDocuments({ parent: parent?._id || null });
  const cat = await Category.create({
    name, parent: parent?._id || null, order,
    description: clean(b.description), image: media(b.image),
    active: b.active !== false, showInMenu: b.showInMenu !== false,
    seo: { title: clean(b.seo?.title, 120), description: clean(b.seo?.description, 320), keywords: clean(b.seo?.keywords) },
  });
  res.status(201).json(cat);
});

// PUT /api/admin/categories/:id   — renaming also renames it on every product that uses it
export const updateCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found');
  const b = req.body;
  const oldName = cat.name;
  if (b.name !== undefined) {
    const name = clean(b.name, 60);
    if (!name) throw new ApiError(400, 'Category name is required');
    cat.name = name;
  }
  if (b.description !== undefined) cat.description = clean(b.description);
  if (b.image !== undefined) {
    if (cat.image?.public_id && cat.image.public_id !== b.image?.public_id) await deleteImages([cat.image.public_id]);
    cat.image = media(b.image);
  }
  // move a type (sub-category) under another main category — its products move with it
  // change the parent — products follow:
  //   sub-category → other category · sub-category → main category · main (without subs) → sub-category
  const wantParent = b.parent === undefined ? undefined : b.parent || null;
  if (wantParent !== undefined && String(wantParent) !== String(cat.parent || null)) {
    if (wantParent && !mongoose.isValidObjectId(wantParent)) throw new ApiError(400, 'Choose a main category');
    const to = wantParent ? await Category.findById(wantParent) : null;
    if (wantParent && (!to || to.parent)) throw new ApiError(400, 'A sub-category can only sit under a main category');
    if (cat.parent) {
      const from = await Category.findById(cat.parent);
      if (to) await Product.updateMany({ category: from?.name, subCategory: oldName }, { $set: { category: to.name } });
      else await Product.updateMany({ category: from?.name, subCategory: oldName }, { $set: { category: cat.name }, $unset: { subCategory: '' } });
    } else {
      if (await Category.exists({ parent: cat._id })) throw new ApiError(400, `“${cat.name}” has sub-categories — move them first`);
      await Product.updateMany({ category: oldName }, { $set: { category: to.name, subCategory: cat.name } });
    }
    cat.parent = to ? to._id : null;
    cat.order = await Category.countDocuments({ parent: cat.parent });
  }
  if (b.active !== undefined) cat.active = Boolean(b.active);
  if (b.showInMenu !== undefined) cat.showInMenu = Boolean(b.showInMenu);
  if (b.seo) cat.seo = { title: clean(b.seo.title, 120), description: clean(b.seo.description, 320), keywords: clean(b.seo.keywords) };
  try {
    await cat.save();
  } catch (err) {
    if (err.code === 11000) throw new ApiError(400, `"${cat.name}" already exists here`);
    throw err;
  }
  if (oldName !== cat.name) {
    if (!cat.parent) await Product.updateMany({ category: oldName }, { $set: { category: cat.name } });
    else {
      const parent = await Category.findById(cat.parent);
      await Product.updateMany({ category: parent?.name, subCategory: oldName }, { $set: { subCategory: cat.name } });
    }
  }
  res.json(cat);
});

// PUT /api/admin/categories/reorder  { ids: [...] }  (siblings, in their new order)
export const reorderCategories = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.filter((id) => mongoose.isValidObjectId(id)) : [];
  await Promise.all(ids.map((id, i) => Category.updateOne({ _id: id }, { $set: { order: i } })));
  res.json({ ok: true });
});

// DELETE /api/admin/categories/:id  — only when no product uses it (move the products first)
export const deleteCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) throw new ApiError(404, 'Category not found');
  let used;
  if (!cat.parent) used = await Product.countDocuments({ category: cat.name });
  else {
    const parent = await Category.findById(cat.parent);
    used = await Product.countDocuments({ category: parent?.name, subCategory: cat.name });
  }
  if (used) throw new ApiError(400, `${used} product${used > 1 ? 's use' : ' uses'} "${cat.name}". Move them to another category first.`);
  const children = cat.parent ? [] : await Category.find({ parent: cat._id });
  await Category.deleteMany({ _id: { $in: [cat._id, ...children.map((c) => c._id)] } });
  await deleteImages([cat.image?.public_id, ...children.map((c) => c.image?.public_id)]);
  res.json({ message: 'Category deleted' });
});

/** Used by the product form: the category must exist, the sub-category is created on the fly. */
export async function ensureCategory(category, subCategory) {
  const rx = (s) => new RegExp(`^${String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const top = await Category.findOne({ parent: null, name: rx(category) });
  if (!top) throw new ApiError(400, `Unknown category "${category}". Add it in Products → Categories first.`);
  if (subCategory && !(await Category.exists({ parent: top._id, name: rx(subCategory) }))) {
    const order = await Category.countDocuments({ parent: top._id });
    // made on the fly from a product: kept out of the header menu until you add it there
    await Category.create({ name: subCategory, parent: top._id, order, showInMenu: false });
  }
  return top.name;
}
