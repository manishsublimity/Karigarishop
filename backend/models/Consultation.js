import mongoose from 'mongoose';

export const CONSULT_STATUSES = ['New', 'Scheduled', 'Done', 'Closed'];
export const CONSULT_TOPICS = ['Outfit design idea', 'Fabric selection', 'Bridal / wedding look', 'Fit & alteration advice', 'Something else'];
export const CONSULT_MODES = ['Phone call', 'WhatsApp', 'Video call', 'Studio visit'];

const mediaSchema = new mongoose.Schema({ url: String, public_id: String }, { _id: false });

const consultationSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    phone: { type: String, required: [true, 'Phone is required'], match: [/^\d{10}$/, 'Enter a valid 10-digit mobile number'] },
    email: { type: String, trim: true, lowercase: true, match: [/^$|^\S+@\S+\.\S+$/, 'Invalid email'] },
    topic: { type: String, enum: CONSULT_TOPICS, required: true },
    mode: { type: String, enum: CONSULT_MODES, default: 'Phone call' },
    preferredDate: Date,
    timeSlot: String,
    budget: { type: String, trim: true, maxlength: 40 },
    message: { type: String, required: [true, 'Tell us a little about what you need'], trim: true, maxlength: 2000 },
    images: { type: [mediaSchema], default: [] },
    status: { type: String, enum: CONSULT_STATUSES, default: 'New', index: true },
    isSample: { type: Boolean, default: false },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    staffNotes: { type: String, maxlength: 2000 },
  },
  { timestamps: true }
);

consultationSchema.pre('validate', async function makeCode(next) {
  if (this.code) return next();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    const code = `KC-${Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')}`;
    // eslint-disable-next-line no-await-in-loop
    if (!(await mongoose.models.Consultation.exists({ code }))) {
      this.code = code;
      break;
    }
  }
  next();
});

export default mongoose.model('Consultation', consultationSchema);
