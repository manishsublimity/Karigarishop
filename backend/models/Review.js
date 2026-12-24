import mongoose from 'mongoose';

// Product reviews written by signed-in customers. New reviews wait for the owner's approval
// (Admin → Customers → Reviews) before they appear on the product page.
export const REVIEW_STATUSES = ['Pending', 'Approved', 'Hidden'];

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, trim: true, maxlength: 80 },
    rating: { type: Number, required: [true, 'Choose a rating'], min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 120 },
    text: { type: String, trim: true, maxlength: 2000 },
    verified: { type: Boolean, default: false }, // bought this product (delivered order)
    status: { type: String, enum: REVIEW_STATUSES, default: 'Pending', index: true },
    reply: { type: String, trim: true, maxlength: 1000 }, // public reply from the store
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, user: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);
