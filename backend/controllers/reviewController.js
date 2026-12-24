import mongoose from 'mongoose';
import Review, { REVIEW_STATUSES } from '../models/Review.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { ApiError, asyncHandler } from '../middleware/error.js';

/** Keep the product's average rating in step with its approved reviews. */
async function refreshRating(productId) {
  const [r] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), status: 'Approved' } },
    { $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } },
  ]);
  await Product.updateOne({ _id: productId }, { $set: { rating: r ? Math.round(r.avg * 10) / 10 : 0, reviewCount: r?.n || 0 } });
}

// GET /api/products/:id/reviews  (public, approved only)
export const productReviews = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid product');
  const list = await Review.find({ product: req.params.id, status: 'Approved' }).sort({ createdAt: -1 }).limit(100).select('name rating title text verified reply createdAt');
  res.json(list);
});

// POST /api/products/:id/reviews  (signed-in customer)  { rating, title, text }
export const createReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id) || !(await Product.exists({ _id: id }))) throw new ApiError(404, 'Product not found');
  const rating = parseInt(req.body.rating, 10);
  if (!(rating >= 1 && rating <= 5)) throw new ApiError(400, 'Choose a rating from 1 to 5 stars');
  const verified = Boolean(await Order.exists({ user: req.user._id, status: 'Delivered', 'items.product': id }));
  const review = await Review.findOneAndUpdate(
    { product: id, user: req.user._id },
    { $set: { rating, title: String(req.body.title || '').slice(0, 120), text: String(req.body.text || '').slice(0, 2000), name: req.user.name, verified, status: 'Pending' } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  await refreshRating(id);
  res.status(201).json({ _id: review._id, message: 'Thank you! Your review will appear once it is approved.' });
});

// GET /api/admin/reviews?status&product&q
export const listReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (REVIEW_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (mongoose.isValidObjectId(req.query.product)) filter.product = req.query.product;
  if (mongoose.isValidObjectId(req.query.user)) filter.user = req.query.user;
  const [list, counts] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).limit(300).populate('product', 'name slug images').populate('user', 'name email'),
    Review.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  res.json({ reviews: list, counts: Object.fromEntries(counts.map((c) => [c._id, c.n])) });
});

// PATCH /api/admin/reviews/:id  { status, reply }
export const updateReview = asyncHandler(async (req, res) => {
  const r = await Review.findById(req.params.id);
  if (!r) throw new ApiError(404, 'Review not found');
  if (req.body.status !== undefined) {
    if (!REVIEW_STATUSES.includes(req.body.status)) throw new ApiError(400, 'Invalid status');
    r.status = req.body.status;
  }
  if (req.body.reply !== undefined) r.reply = String(req.body.reply).slice(0, 1000);
  await r.save();
  await refreshRating(r.product);
  res.json(r);
});

// DELETE /api/admin/reviews/:id
export const deleteReview = asyncHandler(async (req, res) => {
  const r = await Review.findByIdAndDelete(req.params.id);
  if (!r) throw new ApiError(404, 'Review not found');
  await refreshRating(r.product);
  res.json({ message: 'Review deleted' });
});
