import mongoose from 'mongoose';

// Who changed what in the admin panel — Admin → Settings → Activity log.
export const LOG_MODULES = ['Products', 'Categories', 'Colours & fabrics', 'Inventory', 'Orders', 'Returns', 'Customers', 'Reviews', 'Inbox', 'Bookings', 'Consultations', 'Team', 'Roles', 'Service areas', 'Pages', 'Header', 'Footer', 'Testimonials', 'Reels', 'Brand', 'SEO', 'Media', 'Other'];

const logSchema = new mongoose.Schema(
  {
    module: { type: String, enum: LOG_MODULES, default: 'Other', index: true },
    action: { type: String, enum: ['Created', 'Updated', 'Deleted'], required: true },
    summary: { type: String, maxlength: 300 },
    target: { type: String, maxlength: 120 }, // id / key of the thing changed
    path: { type: String, maxlength: 200 },
    user: { id: mongoose.Schema.Types.ObjectId, name: String, role: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
logSchema.index({ createdAt: -1 });

export default mongoose.model('ActivityLog', logSchema);
