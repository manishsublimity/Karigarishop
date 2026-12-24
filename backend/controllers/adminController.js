import mongoose from 'mongoose';
import Order, { ORDER_STATUSES, RETURN_STATUSES } from '../models/Order.js';
import Review from '../models/Review.js';
import Message from '../models/Message.js';
import { deleteImages } from '../config/cloudinary.js';
import { BOOKING_STAGES } from '../models/Booking.js';
import Product, { SIZES } from '../models/Product.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Subscriber from '../models/Subscriber.js';
import Booking from '../models/Booking.js';
import Consultation from '../models/Consultation.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { releaseStock } from '../utils/stock.js';

const TZ = 'Asia/Kolkata';
const NOT_CANCELLED = { status: { $ne: 'Cancelled' } };
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Adds totalStock + stockStatus to each product inside an aggregation.
const stockStages = [
  { $addFields: { totalStock: { $sum: '$sizes.stock' } } },
  {
    $addFields: {
      stockStatus: {
        $switch: {
          branches: [
            { case: { $eq: ['$totalStock', 0] }, then: 'out' },
            { case: { $lte: ['$totalStock', '$lowStockThreshold'] }, then: 'low' },
          ],
          default: 'ok',
        },
      },
    },
  },
];

/* ----------------------------- ANALYTICS ----------------------------- */

// GET /api/admin/analytics?days=30
export const getAnalytics = asyncHandler(async (req, res) => {
  const days = Math.min(365, Math.max(7, parseInt(req.query.days, 10) || 30));
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));
  const inRange = { ...NOT_CANCELLED, createdAt: { $gte: since } };

  const [allTime, range, salesByDay, ordersByStatus, topProducts, salesByCategory, stockSummary, customers, recentOrders, newAppointments, subscribers] =
    await Promise.all([
      Order.aggregate([{ $match: NOT_CANCELLED }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } }]),
      Order.aggregate([{ $match: inRange }, { $group: { _id: null, revenue: { $sum: '$totalPrice' }, orders: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: inRange },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } },
            revenue: { $sum: '$totalPrice' },
            orders: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: inRange },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            name: { $first: '$items.name' },
            image: { $first: '$items.image' },
            qty: { $sum: '$items.qty' },
            revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
          },
        },
        { $sort: { qty: -1 } },
        { $limit: 5 },
      ]),
      Order.aggregate([
        { $match: inRange },
        { $unwind: '$items' },
        { $lookup: { from: 'products', localField: 'items.product', foreignField: '_id', as: 'p' } },
        { $group: { _id: { $ifNull: [{ $arrayElemAt: ['$p.category', 0] }, 'Deleted'] }, revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } } } },
        { $sort: { revenue: -1 } },
      ]),
      Product.aggregate([...stockStages, { $group: { _id: '$stockStatus', count: { $sum: 1 }, units: { $sum: '$totalStock' } } }]),
      User.countDocuments({ role: 'user' }),
      Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
      Appointment.countDocuments({ status: 'New' }),
      Subscriber.countDocuments(),
    ]);

  // Fill days with no orders so the chart has a continuous x-axis.
  const byDay = new Map(salesByDay.map((d) => [d._id, d]));
  const series = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toLocaleDateString('en-CA', { timeZone: TZ });
    series.push({ date: key, revenue: byDay.get(key)?.revenue || 0, orders: byDay.get(key)?.orders || 0 });
  }

  const stock = { ok: 0, low: 0, out: 0, units: 0 };
  stockSummary.forEach((s) => {
    stock[s._id] = s.count;
    stock.units += s.units;
  });

  const r = range[0] || { revenue: 0, orders: 0 };
  const openStatus = { $nin: ['Delivered', 'Cancelled'] };
  const today = new Date(new Date().toDateString());
  const [bookingsByStage, bookingsByGarment, bookingsByDay, customersByDay, pendingReviews, openReturns, unreadMessages, consultByStatus] = await Promise.all([
    Booking.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$garment', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }]),
    Booking.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, n: { $sum: 1 } } }]),
    User.aggregate([{ $match: { role: 'user', createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, n: { $sum: 1 } } }]),
    Review.countDocuments({ status: 'Pending' }),
    Order.countDocuments({ 'returnRequest.status': { $in: ['Requested', 'Approved', 'Picked up'] } }),
    Message.countDocuments({ resolved: false }),
    Consultation.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const bDay = new Map(bookingsByDay.map((d) => [d._id, d.n]));
  const cDay = new Map(customersByDay.map((d) => [d._id, d.n]));
  series.forEach((d) => { d.bookings = bDay.get(d.date) || 0; d.customers = cDay.get(d.date) || 0; });
  const [bkNew, bkOpen, bkUnassigned, bkOverdue, bkRange, consultNew] = await Promise.all([
    Booking.countDocuments({ status: 'New' }),
    Booking.countDocuments({ status: openStatus }),
    Booking.countDocuments({ status: openStatus, assignedTo: null }),
    Booking.countDocuments({ status: openStatus, estimatedCompletion: { $lt: today } }),
    Booking.countDocuments({ createdAt: { $gte: since } }),
    Consultation.countDocuments({ status: 'New' }),
  ]);

  res.json({
    tasks: { pendingReviews, openReturns, unreadMessages },
    bookingsByStage: BOOKING_STAGES.map((st) => ({ status: st, count: bookingsByStage.find((b) => b._id === st)?.n || 0 })).filter((b) => b.count),
    bookingsByGarment: bookingsByGarment.map((g) => ({ garment: g._id, count: g.n })),
    consultationsByStatus: consultByStatus.map((c) => ({ status: c._id, count: c.n })),
    service: { newBookings: bkNew, openBookings: bkOpen, unassigned: bkUnassigned, overdue: bkOverdue, rangeBookings: bkRange, newConsultations: consultNew },
    days,
    totals: {
      revenue: allTime[0]?.revenue || 0,
      orders: allTime[0]?.orders || 0,
      rangeRevenue: r.revenue,
      rangeOrders: r.orders,
      avgOrderValue: r.orders ? Math.round(r.revenue / r.orders) : 0,
      customers,
      products: stock.ok + stock.low + stock.out,
      newAppointments,
      subscribers,
    },
    stock,
    salesByDay: series,
    ordersByStatus: ORDER_STATUSES.map((s) => ({ status: s, count: ordersByStatus.find((o) => o._id === s)?.count || 0 })),
    topProducts,
    salesByCategory: salesByCategory.map((c) => ({ category: c._id, revenue: c.revenue })),
    recentOrders,
  });
});

/* ------------------------------ PRODUCTS ----------------------------- */

// GET /api/admin/products?keyword&category&page  (includes inactive products)
export const getAdminProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(500, parseInt(req.query.limit, 10) || 20);
  const filter = {};
  if (req.query.tag === 'new') filter.isNewArrival = true;
  if (req.query.tag === 'viral') filter.isViral = true;
  if (req.query.tag === 'popular') filter.isFeatured = true;
  if (req.query.keyword) filter.name = { $regex: escapeRegex(req.query.keyword), $options: 'i' };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.subCategory) filter.subCategory = req.query.subCategory;
  if (req.query.ids) filter._id = { $in: String(req.query.ids).split(',').filter((x) => mongoose.isValidObjectId(x)) };
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'hidden') filter.isActive = false;
  if (req.query.status === 'out') filter.$expr = { $eq: [{ $sum: '$sizes.stock' }, 0] };
  if (req.query.status === 'low') filter.$expr = { $and: [{ $gt: [{ $sum: '$sizes.stock' }, 0] }, { $lte: [{ $sum: '$sizes.stock' }, '$lowStockThreshold'] }] };
  if (filter.name) { filter.$or = [{ name: filter.name }, { sku: filter.name }, { subCategory: filter.name }]; delete filter.name; }
  const SORTS = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, name: { name: 1 }, price_asc: { price: 1 }, price_desc: { price: -1 }, sold: { sold: -1 } };

  const [products, total] = await Promise.all([
    Product.find(filter).sort(SORTS[req.query.sort] || SORTS.newest).skip((page - 1) * limit).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ products, page, pages: Math.ceil(total / limit) || 1, total });
});

// POST /api/admin/products/bulk  { ids: [...], action }
//   action: delete | show | hide | popular | unpopular | new | unnew | viral | unviral | category (+ category, subCategory)
export const bulkProducts = asyncHandler(async (req, res) => {
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).filter((id) => mongoose.isValidObjectId(id));
  if (!ids.length) throw new ApiError(400, 'Select at least one product');
  const { action } = req.body;
  const flags = {
    show: { isActive: true }, hide: { isActive: false },
    popular: { isFeatured: true }, unpopular: { isFeatured: false },
    new: { isNewArrival: true }, unnew: { isNewArrival: false },
    viral: { isViral: true }, unviral: { isViral: false },
  };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (action === 'delete') {
    const products = await Product.find({ _id: { $in: ids } }, 'images videos');
    await Product.deleteMany({ _id: { $in: ids } });
    await deleteImages(products.flatMap((p) => [...p.images, ...(p.videos || [])].map((i) => i.public_id)));
    return res.json({ message: `${plural(products.length, 'product')} deleted` });
  }
  if (action === 'category') {
    const { ensureCategory } = await import('./categoryController.js');
    const category = await ensureCategory(req.body.category, req.body.subCategory);
    const out = await Product.updateMany({ _id: { $in: ids } }, { $set: { category, subCategory: req.body.subCategory || '' } });
    return res.json({ message: `${plural(out.modifiedCount, 'product')} moved to ${category}` });
  }
  if (!flags[action]) throw new ApiError(400, 'Unknown bulk action');
  const out = await Product.updateMany({ _id: { $in: ids } }, { $set: flags[action] });
  return res.json({ message: `${plural(out.modifiedCount, 'product')} updated` });
});

/* -------------------------------- STOCK ------------------------------ */

// GET /api/admin/stock?status=all|low|out&keyword
export const getStock = asyncHandler(async (req, res) => {
  const { status = 'all', keyword } = req.query;
  const match = {};
  if (keyword) match.name = { $regex: escapeRegex(keyword), $options: 'i' };

  const products = await Product.aggregate([
    { $match: match },
    ...stockStages,
    ...(status === 'low' || status === 'out' ? [{ $match: { stockStatus: status } }] : []),
    { $sort: { totalStock: 1, name: 1 } },
    {
      $project: {
        name: 1, slug: 1, category: 1, price: 1, sizes: 1, sold: 1, isActive: 1,
        lowStockThreshold: 1, totalStock: 1, stockStatus: 1, image: { $arrayElemAt: ['$images.url', 0] },
      },
    },
  ]);
  res.json(products);
});

// PATCH /api/admin/stock/:id
//   { sizes: [{ size, stock }] }      -> replace all size stocks
//   { size, adjust: 5 | -2 }          -> atomic +/- on one size (adds the size if missing and adjust > 0)
//   { lowStockThreshold }             -> optional, alongside either of the above
export const updateStock = asyncHandler(async (req, res) => {
  const { sizes, size, adjust, lowStockThreshold } = req.body;
  const set = {};
  if (lowStockThreshold !== undefined) set.lowStockThreshold = Math.max(0, parseInt(lowStockThreshold, 10) || 0);

  let product;
  if (Array.isArray(sizes)) {
    const seen = new Set();
    set.sizes = sizes.map((s) => {
      if (!SIZES.includes(s.size) || seen.has(s.size)) throw new ApiError(400, `Invalid or duplicate size: ${s.size}`);
      seen.add(s.size);
      return { size: s.size, stock: Math.max(0, parseInt(s.stock, 10) || 0) };
    });
    product = await Product.findByIdAndUpdate(req.params.id, { $set: set }, { new: true, runValidators: true });
  } else if (size !== undefined && adjust !== undefined) {
    const delta = parseInt(adjust, 10);
    if (!SIZES.includes(size) || !delta) throw new ApiError(400, 'Valid size and non-zero adjust are required');

    const withSet = (u) => (Object.keys(set).length ? { ...u, $set: set } : u);
    const guard = delta < 0 ? { $elemMatch: { size, stock: { $gte: -delta } } } : { $elemMatch: { size } };
    product = await Product.findOneAndUpdate(
      { _id: req.params.id, sizes: guard },
      withSet({ $inc: { 'sizes.$.stock': delta } }),
      { new: true }
    );
    if (!product && delta > 0) {
      product = await Product.findOneAndUpdate(
        { _id: req.params.id, 'sizes.size': { $ne: size } },
        withSet({ $push: { sizes: { size, stock: delta } } }),
        { new: true }
      );
    }
    if (!product) throw new ApiError(400, 'Cannot reduce stock below zero');
  } else if (Object.keys(set).length) {
    product = await Product.findByIdAndUpdate(req.params.id, { $set: set }, { new: true });
  } else {
    throw new ApiError(400, 'Nothing to update');
  }

  if (!product) throw new ApiError(404, 'Product not found');
  res.json(product);
});

/* -------------------------------- ORDERS ----------------------------- */

// GET /api/admin/orders?status&page
export const getOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = 20;
  const filter = {};
  if (req.query.status === 'returns') filter['returnRequest.status'] = { $exists: true };
  else if (req.query.status === 'open') filter.status = { $in: ['Pending', 'Processing', 'Shipped'] };
  else if (req.query.status) filter.status = req.query.status;
  if (mongoose.isValidObjectId(req.query.user)) filter.user = req.query.user;
  if (req.query.q) {
    const q = String(req.query.q).trim().replace(/^#/, '');
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ 'shippingAddress.fullName': rx }, { 'shippingAddress.phone': rx }, { 'items.name': rx }];
    if (/^[a-f\d]{4,24}$/i.test(q)) filter.$or.push({ $expr: { $regexMatch: { input: { $toString: '$_id' }, regex: `${q.toLowerCase()}$` } } });
  }
  const [orders, total, byStatus, returns] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('user', 'name email phone'),
    Order.countDocuments(filter),
    Order.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    Order.countDocuments({ 'returnRequest.status': { $exists: true } }),
  ]);
  const counts = Object.fromEntries(byStatus.map((c) => [c._id, c.n]));
  counts.returns = returns;
  counts.all = byStatus.reduce((a, c) => a + c.n, 0);
  counts.open = (counts.Pending || 0) + (counts.Processing || 0) + (counts.Shipped || 0);
  res.json({ orders, page, pages: Math.ceil(total / limit) || 1, total, counts });
});

// PUT /api/admin/orders/:id/status  { status }
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  if (adminNote !== undefined && status === undefined) {
    const o = await Order.findByIdAndUpdate(req.params.id, { adminNote: String(adminNote).slice(0, 1000) }, { new: true }).populate('user', 'name email phone');
    if (!o) throw new ApiError(404, 'Order not found');
    return res.json(o);
  }
  if (!ORDER_STATUSES.includes(status)) throw new ApiError(400, 'Invalid status');

  const update = { status };
  if (status === 'Delivered') Object.assign(update, { deliveredAt: new Date(), isPaid: true, paidAt: new Date() });

  // Cancelled is final: stock was already returned, so it must not be "un-cancelled".
  const order = await Order.findOneAndUpdate({ _id: req.params.id, status: { $ne: 'Cancelled' } }, update, { new: false });
  if (!order) throw new ApiError(400, 'Order not found or already cancelled');
  if (status === 'Cancelled') await releaseStock(order.items);

  return res.json(await Order.findById(order._id).populate('user', 'name email phone'));
});

// PATCH /api/admin/orders/:id/return  { status, note, restock }
// restock:true (with Picked up / Refunded / Exchanged) puts the items back into stock — only once.
export const updateReturn = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  const { status, note, restock } = req.body;
  if (!RETURN_STATUSES.includes(status)) throw new ApiError(400, 'Invalid return status');
  const rr = order.returnRequest?.status ? order.returnRequest : { type: 'Return', requestedAt: new Date() };
  rr.status = status;
  rr.updatedAt = new Date();
  if (note !== undefined) rr.note = String(note).slice(0, 500);
  if (restock && ['Refunded', 'Exchanged', 'Picked up'].includes(status) && !rr.restocked) {
    await releaseStock(order.items);
    rr.restocked = true;
  }
  order.returnRequest = rr;
  if (status === 'Refunded') order.status = 'Returned';
  await order.save();
  res.json(await Order.findById(order._id).populate('user', 'name email phone'));
});

/* -------------------------------- USERS ------------------------------ */

// GET /api/admin/users
export const getUsers = asyncHandler(async (req, res) => {
  const match = { role: 'user' };
  if (req.query.q) {
    const rx = { $regex: escapeRegex(String(req.query.q)), $options: 'i' };
    match.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const users = await User.aggregate([
    { $match: match },
    { $sort: { createdAt: -1 } },
    { $lookup: { from: 'reviews', localField: '_id', foreignField: 'user', as: 'reviews' } },
    { $lookup: { from: 'bookings', localField: '_id', foreignField: 'user', as: 'bookings' } },
    { $lookup: { from: 'orders', localField: '_id', foreignField: 'user', as: 'orders' } },
    {
      $project: {
        name: 1, email: 1, phone: 1, role: 1, createdAt: 1, active: 1,
        orderCount: { $size: '$orders' },
        reviewCount: { $size: '$reviews' },
        bookingCount: { $size: '$bookings' },
        returnCount: { $size: { $filter: { input: '$orders', cond: { $gt: ['$$this.returnRequest.status', null] } } } },
        lastOrderAt: { $max: '$orders.createdAt' },
        totalSpent: {
          $sum: { $map: { input: { $filter: { input: '$orders', cond: { $ne: ['$$this.status', 'Cancelled'] } } }, in: '$$this.totalPrice' } },
        },
      },
    },
  ]);
  res.json(users);
});

// GET /api/admin/users/:id — one customer: profile, orders, bookings, reviews, returns, messages
export const getCustomer = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid customer');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Customer not found');
  const bookingOr = [{ user: user._id }];
  if (user.phone) bookingOr.push({ phone: user.phone });
  const [orders, bookings, reviews, messages] = await Promise.all([
    Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(50),
    Booking.find({ $or: bookingOr }).sort({ createdAt: -1 }).limit(50).select('code garment status date createdAt quotedPrice'),
    Review.find({ user: user._id }).sort({ createdAt: -1 }).populate('product', 'name slug images'),
    Message.find({ email: user.email }).sort({ createdAt: -1 }).limit(50),
  ]);
  const spent = orders.filter((o) => !['Cancelled', 'Returned'].includes(o.status)).reduce((a, o) => a + o.totalPrice, 0);
  res.json({
    user: { ...user.toPublic(), createdAt: user.createdAt },
    stats: { orders: orders.length, spent, bookings: bookings.length, reviews: reviews.length, returns: orders.filter((o) => o.returnRequest?.status).length },
    orders, bookings, reviews, messages,
  });
});

// PATCH /api/admin/users/:id  { active }  — block / unblock a customer account
export const updateCustomer = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'user' });
  if (!user) throw new ApiError(404, 'Customer not found');
  if (req.body.active !== undefined) user.active = Boolean(req.body.active);
  await user.save();
  res.json(user.toPublic());
});

// GET /api/admin/counts — the small numbers next to sidebar links
export const getCounts = asyncHandler(async (req, res) => {
  const [openOrders, returns, pendingReviews, unreadMessages, newBookings, newConsultations, lowStock] = await Promise.all([
    Order.countDocuments({ status: { $in: ['Pending', 'Processing'] } }),
    Order.countDocuments({ 'returnRequest.status': { $in: ['Requested', 'Approved', 'Picked up'] } }),
    Review.countDocuments({ status: 'Pending' }),
    Message.countDocuments({ resolved: false }),
    Booking.countDocuments({ status: 'New' }),
    Consultation.countDocuments({ status: 'New' }),
    Product.countDocuments({ isActive: true, $expr: { $lte: [{ $sum: '$sizes.stock' }, '$lowStockThreshold'] } }),
  ]);
  res.json({ openOrders, returns, pendingReviews, unreadMessages, newBookings, newConsultations, lowStock });
});
