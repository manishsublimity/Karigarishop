import Product, { SIZES, STYLES } from '../models/Product.js';
import Category from '../models/Category.js';
import Setting from '../models/Setting.js';
import { ensureCategory } from './categoryController.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { uploadMany, deleteImages, imagesFromUrls, youtubeId } from '../config/cloudinary.js';

const MAX_IMAGES = 8;

const parseJSON = (value, fallback) => {
  if (value === undefined || value === '') return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    throw new ApiError(400, 'Invalid JSON in form field');
  }
};

// `imageUrls`: JSON array of http(s) image links added from the admin form.
function parseImageUrls(raw) {
  const urls = parseJSON(raw, []);
  if (!Array.isArray(urls)) throw new ApiError(400, 'imageUrls must be an array');
  return [...new Set(urls.map((u) => String(u).trim()).filter(Boolean))].map((u) => {
    let parsed;
    try {
      parsed = new URL(u);
    } catch {
      throw new ApiError(400, `Not a valid image link: ${u}`);
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new ApiError(400, `Image links must start with http(s): ${u}`);
    return parsed.href;
  });
}

/**
 * Move the chosen cover image to the front.
 * `cover` is either an existing public_id, "file:<index>" (nth uploaded file) or "link:<index>" (nth image link).
 */
function withCover(images, cover, { files, urls }) {
  if (!cover) return images;
  let pick;
  const m = /^(file|link):(\d+)$/.exec(cover);
  if (m) pick = (m[1] === 'file' ? files : urls)[Number(m[2])];
  else pick = images.find((img) => img.public_id === cover);
  return pick ? [pick, ...images.filter((img) => img !== pick)] : images;
}

/**
 * Put images in the order the admin dragged them into.
 * `imageOrder` = JSON array of keys: an existing public_id, or "file:<index>" for a new upload.
 */
function applyOrder(images, rawOrder, files) {
  const order = parseJSON(rawOrder, null);
  if (!Array.isArray(order) || !order.length) return images;
  const pick = (key) => { const m = /^file:(\d+)$/.exec(key); return m ? files[Number(m[1])] : images.find((img) => img.public_id === key); };
  const sorted = order.map(pick).filter(Boolean);
  return [...new Set([...sorted, ...images])].filter((img) => images.includes(img));
}

// Admin form sends multipart/form-data, so everything arrives as strings.
function parseProductBody(body) {
  const data = {};
  ['name', 'description', 'category', 'subCategory', 'fabric', 'color', 'sku'].forEach((k) => {
    if (body[k] !== undefined) data[k] = String(body[k]).trim();
  });
  ['price', 'mrp', 'lowStockThreshold'].forEach((k) => {
    if (body[k] !== undefined && body[k] !== '') data[k] = Number(body[k]);
  });
  ['isFeatured', 'isActive', 'isNewArrival', 'isViral', 'onRunway'].forEach((k) => {
    if (body[k] !== undefined) data[k] = body[k] === true || body[k] === 'true';
  });
  if (body.seo !== undefined) {
    const seo = parseJSON(body.seo, {});
    data.seo = { title: String(seo.title || '').slice(0, 120), description: String(seo.description || '').slice(0, 320), keywords: String(seo.keywords || '').slice(0, 400) };
  }
  if (body.styles !== undefined) {
    const styles = parseJSON(body.styles, []);
    if (!Array.isArray(styles) || styles.some((s) => !STYLES.includes(s))) throw new ApiError(400, 'Invalid styles');
    data.styles = [...new Set(styles)];
  }
  if (body.sizes !== undefined) {
    const sizes = parseJSON(body.sizes, []);
    if (!Array.isArray(sizes)) throw new ApiError(400, 'sizes must be an array');
    const seen = new Set();
    data.sizes = sizes.map(({ size, stock }) => {
      if (!SIZES.includes(size)) throw new ApiError(400, `Invalid size: ${size}`);
      if (seen.has(size)) throw new ApiError(400, `Duplicate size: ${size}`);
      seen.add(size);
      return { size, stock: Math.max(0, parseInt(stock, 10) || 0) };
    });
  }
  return data;
}

// GET /api/products  ?keyword&category&subCategory&size&minPrice&maxPrice&featured&sort&page&limit
export const getProducts = asyncHandler(async (req, res) => {
  const { keyword, category, subCategory, size, minPrice, maxPrice, featured, exclude, style, color, tag, sort = 'newest' } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(48, parseInt(req.query.limit, 10) || 12);
  const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const filter = { isActive: true };
  if (keyword) {
    const rx = { $regex: esc(keyword), $options: 'i' };
    filter.$or = [{ name: rx }, { subCategory: rx }, { color: rx }, { fabric: rx }, { styles: rx }];
  }
  if (category) filter.category = category;
  if (subCategory) filter.subCategory = subCategory;
  if (style && STYLES.includes(style)) filter.styles = style;
  if (color) filter.color = { $regex: `^${esc(color)}$`, $options: 'i' };
  if (size) filter.sizes = { $elemMatch: { size, stock: { $gt: 0 } } };
  if (featured === 'true' || tag === 'popular') filter.isFeatured = true;
  if (tag === 'new') filter.isNewArrival = true;
  if (tag === 'runway') filter.onRunway = true;
  if (tag === 'viral') filter.isViral = true;
  if (tag === 'sale') filter.$expr = { $gt: ['$mrp', '$price'] };
  if (exclude && /^[a-f\d]{24}$/i.test(exclude)) filter._id = { $ne: exclude };
  // hand-picked products (home page tabs): ?ids=a,b,c — returned in that order
  const pickedIds = String(req.query.ids || '').split(',').filter((x) => /^[a-f\d]{24}$/i.test(x)).slice(0, 48);
  if (req.query.ids !== undefined) filter._id = { $in: pickedIds };
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  const sortMap = { newest: { createdAt: -1 }, price_asc: { price: 1 }, price_desc: { price: -1 }, popular: { sold: -1 } };

  const [products, total] = await Promise.all([
    Product.find(filter).sort(sortMap[sort] || sortMap.newest).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);

  if (pickedIds.length) products.sort((x, y) => pickedIds.indexOf(String(x._id)) - pickedIds.indexOf(String(y._id)));
  res.json({ products, page, pages: Math.ceil(total / limit) || 1, total });
});

// GET /api/products/meta?category  (subCategories are scoped to the category when given)
export const getMeta = asyncHandler(async (req, res) => {
  const base = { isActive: true };
  if (req.query.category) base.category = String(req.query.category);
  const [cats, settings] = await Promise.all([Category.find({ active: true }).sort({ order: 1, name: 1 }).lean(), Setting.get()]);
  const tops = cats.filter((c) => !c.parent);
  const top = tops.find((t) => t.name === base.category);
  const [subCategories, colors, styles] = await Promise.all([
    Product.distinct('subCategory', { ...base, subCategory: { $nin: [null, ''] } }),
    Product.distinct('color', { ...base, color: { $nin: [null, ''] } }),
    Product.distinct('styles', base),
  ]);
  res.json({
    categories: tops.map((t) => t.name),
    categoryTree: tops.map((t) => ({ name: t.name, subCategories: cats.filter((c) => String(c.parent) === String(t._id)).map((c) => c.name) })),
    sizes: SIZES,
    subCategories: [...new Set([...(top ? cats.filter((c) => String(c.parent) === String(top._id)).map((c) => c.name) : []), ...subCategories])].sort(),
    colors: colors.sort(),
    colorOptions: settings.colors || [],
    fabricOptions: settings.fabrics || [],
    styles: STYLES.filter((s) => styles.includes(s)),
    allStyles: STYLES,
  });
});

// GET /api/products/menu — everything the header mega-menu needs, in one call:
// per category: its sub-categories with counts + a cover image, and the style collections.
export const getMenu = asyncHandler(async (req, res) => {
  const rows = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: { category: '$category', sub: '$subCategory' }, count: { $sum: 1 }, image: { $first: { $arrayElemAt: ['$images.url', 0] } } } },
    { $sort: { count: -1 } },
  ]);
  const styles = await Product.aggregate([
    { $match: { isActive: true } },
    { $unwind: '$styles' },
    { $group: { _id: { category: '$category', style: '$styles' }, count: { $sum: 1 }, image: { $first: { $arrayElemAt: ['$images.url', 0] } } } },
  ]);
  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, new: { $sum: { $cond: ['$isNewArrival', 1, 0] } }, viral: { $sum: { $cond: ['$isViral', 1, 0] } }, popular: { $sum: { $cond: ['$isFeatured', 1, 0] } }, total: { $sum: 1 } } },
  ]);
  const cats = await Category.find({ active: true }).sort({ order: 1, name: 1 }).lean();
  const order = cats.filter((c) => !c.parent && c.showInMenu !== false).map((c) => c.name);
  const subOrder = (cat) => { const t = cats.find((c) => !c.parent && c.name === cat); return t ? cats.filter((c) => String(c.parent) === String(t._id)).map((c) => c.name) : []; };
  // sub-categories taken out of the menu (or hidden in the shop) don't show in the dropdown
  const allCats = await Category.find({ parent: { $ne: null } }).select('name parent active showInMenu').lean();
  const hiddenSub = (cat, sub) => { const t = cats.find((c) => !c.parent && c.name === cat); const s = t && allCats.find((c) => String(c.parent) === String(t._id) && c.name === sub); return Boolean(s && (s.showInMenu === false || s.active === false)); };
  const catImage = (cat) => cats.find((c) => !c.parent && c.name === cat)?.image?.url;
  const menu = order.map((category) => ({
    category,
    count: rows.filter((r) => r._id.category === category).reduce((s, r) => s + r.count, 0),
    image: catImage(category) || rows.find((r) => r._id.category === category)?.image || null,
    subCategories: rows.filter((r) => r._id.category === category && r._id.sub && !hiddenSub(category, r._id.sub)).map((r) => ({ name: r._id.sub, count: r.count, image: cats.find((c) => c.parent && c.name === r._id.sub)?.image?.url || r.image }))
      .sort((a, b) => { const o = subOrder(category); const ia = o.indexOf(a.name); const ib = o.indexOf(b.name); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || b.count - a.count; }),
    styles: STYLES.map((s) => styles.find((x) => x._id.category === category && x._id.style === s)).filter(Boolean).map((x) => ({ name: x._id.style, count: x.count, image: x.image })),
  })).filter((m) => m.count > 0);
  res.json({ menu, tags: counts[0] || { new: 0, viral: 0, popular: 0, total: 0 } });
});

// GET /api/products/:idOrSlug
export const getProduct = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = /^[a-f\d]{24}$/i.test(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug };
  const product = await Product.findOne(query);
  const isAdmin = ['admin', 'manager'].includes(req.user?.role);
  if (!product || (!product.isActive && !isAdmin)) throw new ApiError(404, 'Product not found');
  res.json(product);
});


const MAX_VIDEOS = 4;

// YouTube links typed in the admin form → { url, public_id: "yt:<id>", kind: "youtube" }
function parseVideoLinks(raw) {
  const links = parseJSON(raw, []);
  if (!Array.isArray(links)) throw new ApiError(400, 'videoLinks must be an array');
  return [...new Set(links.map((l) => String(l).trim()).filter(Boolean))].map((l) => {
    const id = youtubeId(l);
    if (!id) throw new ApiError(400, `Only YouTube links are supported for videos: ${l}`);
    return { url: `https://www.youtube.com/watch?v=${id}`, public_id: `yt:${id}`, kind: 'youtube' };
  });
}

const fileList = (req, field) => (Array.isArray(req.files) ? req.files : req.files?.[field] || []);

// POST /api/products  (admin, multipart: images[] + videos[] + fields)
export const createProduct = asyncHandler(async (req, res) => {
  const data = parseProductBody(req.body);
  if (!data.name || data.price === undefined || !data.category) throw new ApiError(400, 'Name, price and category are required');
  data.category = await ensureCategory(data.category, data.subCategory);
  const urls = parseImageUrls(req.body.imageUrls);
  const imageFiles = fileList(req, 'images');
  const videoFiles = fileList(req, 'videos');
  const ytVideos = parseVideoLinks(req.body.videoLinks);
  if (!imageFiles.length && !urls.length) throw new ApiError(400, 'Please add at least one image');
  if (imageFiles.length + urls.length > MAX_IMAGES) throw new ApiError(400, `Maximum ${MAX_IMAGES} images per product`);
  if (videoFiles.length + ytVideos.length > MAX_VIDEOS) throw new ApiError(400, `Maximum ${MAX_VIDEOS} videos per product`);

  const uploaded = await uploadMany(imageFiles);
  const uploadedVideos = (await uploadMany(videoFiles)).map((v) => ({ ...v, kind: 'file' }));
  const images = applyOrder(withCover([...uploaded, ...imagesFromUrls(urls)], req.body.cover, { files: uploaded, urls: imagesFromUrls(urls) }), req.body.imageOrder, uploaded);
  try {
    const product = await Product.create({ ...data, images, videos: [...uploadedVideos, ...ytVideos] });
    res.status(201).json(product);
  } catch (err) {
    await deleteImages([...images, ...uploadedVideos].map((i) => i.public_id)); // don't leave orphans
    throw err;
  }
});

// PUT /api/products/:id  (admin, multipart: new images[]/videos[] + removeImages/removeVideos JSON + fields)
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');

  const data = parseProductBody(req.body);
  if (data.category !== undefined || data.subCategory !== undefined) data.category = await ensureCategory(data.category ?? product.category, data.subCategory ?? product.subCategory);
  const removeIds = parseJSON(req.body.removeImages, []);
  const removeVideoIds = parseJSON(req.body.removeVideos, []);
  const urls = parseImageUrls(req.body.imageUrls);
  const imageFiles = fileList(req, 'images');
  const videoFiles = fileList(req, 'videos');
  const ytVideos = parseVideoLinks(req.body.videoLinks);

  const remaining = product.images.filter((img) => !removeIds.includes(img.public_id));
  const total = remaining.length + imageFiles.length + urls.length;
  if (!total) throw new ApiError(400, 'Product must have at least one image');
  if (total > MAX_IMAGES) throw new ApiError(400, `Maximum ${MAX_IMAGES} images per product`);
  const remainingVideos = product.videos.filter((v) => !removeVideoIds.includes(v.public_id));
  if (remainingVideos.length + videoFiles.length + ytVideos.length > MAX_VIDEOS) throw new ApiError(400, `Maximum ${MAX_VIDEOS} videos per product`);

  const newImages = imageFiles.length ? await uploadMany(imageFiles) : [];
  const newVideos = videoFiles.length ? (await uploadMany(videoFiles)).map((v) => ({ ...v, kind: 'file' })) : [];
  const urlImages = imagesFromUrls(urls);
  const images = applyOrder(withCover([...remaining, ...newImages, ...urlImages], req.body.cover, { files: newImages, urls: urlImages }), req.body.imageOrder, newImages);
  Object.assign(product, data, { images, videos: [...remainingVideos, ...newVideos, ...ytVideos] });

  try {
    await product.save();
  } catch (err) {
    await deleteImages([...newImages, ...newVideos].map((i) => i.public_id));
    throw err;
  }
  await deleteImages([
    ...removeIds.filter((id) => !remaining.some((img) => img.public_id === id)),
    ...removeVideoIds.filter((id) => !remainingVideos.some((v) => v.public_id === id)),
  ]);
  res.json(product);
});

// DELETE /api/products/:id  (admin)
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  await product.deleteOne();
  await deleteImages([...product.images, ...(product.videos || [])].map((i) => i.public_id));
  res.json({ message: 'Product deleted' });
});

// GET /api/admin/options/usage — how many products / pieces use each colour and fabric
export const optionUsage = asyncHandler(async (req, res) => {
  const agg = (field) => Product.aggregate([
    { $match: { [field]: { $nin: [null, ''] } } },
    { $group: { _id: `$${field}`, products: { $sum: 1 }, units: { $sum: { $sum: '$sizes.stock' } }, active: { $sum: { $cond: ['$isActive', 1, 0] } } } },
  ]);
  const [colors, fabrics] = await Promise.all([agg('color'), agg('fabric')]);
  const map = (rows) => Object.fromEntries(rows.map((r) => [r._id, { products: r.products, units: r.units, active: r.active }]));
  res.json({ colors: map(colors), fabrics: map(fabrics) });
});
