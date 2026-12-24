import mongoose from 'mongoose';

export const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'];
// A customer asks to return / exchange a delivered order; the owner moves it through these.
export const RETURN_STATUSES = ['Requested', 'Approved', 'Picked up', 'Refunded', 'Exchanged', 'Rejected'];

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    image: String,
    size: { type: String, required: true },
    price: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: [(v) => v.length > 0, 'Order has no items'] },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      address: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
    paymentMethod: { type: String, enum: ['COD'], default: 'COD' },
    itemsPrice: { type: Number, required: true },
    shippingPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    isPaid: { type: Boolean, default: false },
    paidAt: Date,
    status: { type: String, enum: ORDER_STATUSES, default: 'Pending' },
    deliveredAt: Date,
    returnRequest: {
      status: { type: String, enum: RETURN_STATUSES },
      type: { type: String, enum: ['Return', 'Exchange'], default: 'Return' },
      reason: { type: String, trim: true, maxlength: 500 },
      requestedAt: Date,
      updatedAt: Date,
      note: { type: String, trim: true, maxlength: 500 }, // owner's note, shown to the customer
      restocked: { type: Boolean, default: false },
    },
    adminNote: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);
