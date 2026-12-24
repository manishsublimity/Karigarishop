import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { ApiError, asyncHandler } from '../middleware/error.js';
import { reserveStock, releaseStock } from '../utils/stock.js';

export const FREE_SHIPPING_ABOVE = 2999;
export const SHIPPING_FEE = 99;

// POST /api/orders   body: { items: [{ product, size, qty }], shippingAddress }
export const createOrder = asyncHandler(async (req, res) => {
  const { items = [], shippingAddress } = req.body;
  if (!Array.isArray(items) || !items.length) throw new ApiError(400, 'Cart is empty');

  const ids = [...new Set(items.map((i) => i.product))];
  if (!ids.every((id) => mongoose.isValidObjectId(id))) throw new ApiError(400, 'Invalid product in cart');
  const products = await Product.find({ _id: { $in: ids }, isActive: true });
  const byId = new Map(products.map((p) => [String(p._id), p]));

  // Prices always come from the database, never from the client.
  const lines = items.map(({ product, size, qty }) => {
    const p = byId.get(String(product));
    const quantity = parseInt(qty, 10);
    if (!p) throw new ApiError(400, 'A product in your cart is no longer available');
    if (!quantity || quantity < 1) throw new ApiError(400, 'Invalid quantity');
    if (!p.sizes.some((s) => s.size === size)) throw new ApiError(400, `Size ${size} not available for ${p.name}`);
    return { product: p._id, name: p.name, image: p.images[0]?.url, size, price: p.price, qty: quantity };
  });

  const itemsPrice = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const shippingPrice = itemsPrice >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;

  await reserveStock(lines);
  try {
    const order = await Order.create({
      user: req.user._id,
      items: lines,
      shippingAddress,
      itemsPrice,
      shippingPrice,
      totalPrice: itemsPrice + shippingPrice,
    });
    res.status(201).json(order);
  } catch (err) {
    await releaseStock(lines);
    throw err;
  }
});

// GET /api/orders/mine
export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

// GET /api/orders/:id
export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');
  if (!['admin', 'manager'].includes(req.user.role) && String(order.user._id) !== String(req.user._id)) throw new ApiError(404, 'Order not found');
  res.json(order);
});

export const RETURN_WINDOW_DAYS = 7;

// PUT /api/orders/:id/return  { type: 'Return' | 'Exchange', reason }  (delivered, within the return window)
export const requestReturn = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found');
  if (order.status !== 'Delivered') throw new ApiError(400, 'Returns can be requested once the order is delivered');
  if (order.returnRequest?.status) throw new ApiError(400, 'A return request already exists for this order');
  const since = order.deliveredAt || order.updatedAt;
  if (Date.now() - new Date(since).getTime() > RETURN_WINDOW_DAYS * 864e5) throw new ApiError(400, `Returns are accepted within ${RETURN_WINDOW_DAYS} days of delivery`);
  const reason = String(req.body.reason || '').trim();
  if (reason.length < 5) throw new ApiError(400, 'Please tell us why you want to return it');
  order.returnRequest = { status: 'Requested', type: req.body.type === 'Exchange' ? 'Exchange' : 'Return', reason: reason.slice(0, 500), requestedAt: new Date(), updatedAt: new Date() };
  await order.save();
  res.json(order);
});

// PUT /api/orders/:id/cancel  (customer can cancel only while Pending)
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: 'Pending' },
    { status: 'Cancelled' },
    { new: true }
  );
  if (!order) throw new ApiError(400, 'Only pending orders can be cancelled');
  await releaseStock(order.items);
  res.json(order);
});
