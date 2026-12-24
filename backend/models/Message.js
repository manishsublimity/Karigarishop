import mongoose from 'mongoose';

export const MESSAGE_TOPICS = ['Order help', 'Returns & exchanges', 'Bespoke / custom order', 'Product question', 'Other'];

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 100 },
    email: { type: String, required: [true, 'Email is required'], trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email'] },
    phone: { type: String, trim: true, match: [/^$|^\d{10}$/, 'Enter a valid 10-digit phone'] },
    topic: { type: String, enum: MESSAGE_TOPICS, default: 'Other' },
    orderId: { type: String, trim: true, maxlength: 40 },
    message: { type: String, required: [true, 'Message is required'], trim: true, maxlength: 2000 },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);
