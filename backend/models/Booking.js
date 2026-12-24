import mongoose from 'mongoose';

// The journey of a "Book a Tailor" request, in order. Staff move a booking through these.
export const BOOKING_STAGES = [
  'New',
  'Confirmed',
  'Assigned',
  'Measurement & pickup',
  'In stitching',
  'Trial & quality check',
  'Packed',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];
// What we stitch, per person — the booking form shows the list for the chosen "for whom".
export const GARMENTS_BY = {
  Women: ['Blouse', 'Suit / Kurti', 'Lehenga', 'Anarkali', 'Saree fall & pico', 'Gown / Dress', 'Co-ord / Western', 'Alteration', 'Other'],
  Men: ['Shirt', 'Trousers', 'Suit / Blazer', 'Sherwani', 'Kurta / Pathani', 'Jodhpuri / Bandhgala', 'Indo-Western', 'Alteration', 'Other'],
  Kids: ['Girls lehenga / frock', 'Girls ethnic set', 'Boys kurta set', 'Boys sherwani', 'Kids party wear', 'School uniform', 'Alteration', 'Other'],
};
// every value (plus older ones, so existing bookings stay valid)
export const GARMENTS = [...new Set([...Object.values(GARMENTS_BY).flat(), 'Sherwani / Kurta', 'Kids wear'])];

const mediaSchema = new mongoose.Schema({ url: String, public_id: String }, { _id: false });
const eventSchema = new mongoose.Schema(
  { status: String, note: String, by: String, at: { type: Date, default: Date.now } },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set when the customer was signed in

    // who & how to reach
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    phone: { type: String, required: [true, 'Phone is required'], match: [/^\d{10}$/, 'Enter a valid 10-digit mobile number'] },
    email: { type: String, trim: true, lowercase: true, match: [/^$|^\S+@\S+\.\S+$/, 'Invalid email'] },

    // what to make
    forWhom: { type: String, enum: ['Women', 'Men', 'Kids'], default: 'Women' },
    garment: { type: String, enum: GARMENTS, required: [true, 'Choose what you want stitched'] },
    quantity: { type: Number, default: 1, min: 1, max: 50 },
    fabric: { type: String, enum: ['have', 'need'], required: [true, 'Tell us about the fabric'] },
    design: { type: String, enum: ['have', 'need'], required: [true, 'Tell us about the design'] },
    designImages: { type: [mediaSchema], default: [] },
    designLink: { type: String, trim: true, maxlength: 500 },
    measurement: { type: String, enum: ['visit', 'sample'], default: 'visit' }, // take at home, or copy a sample garment

    // when & where
    date: { type: Date, required: [true, 'Choose a visit date'] },
    timeSlot: { type: String, required: [true, 'Choose a time slot'] },
    address: { type: String, required: [true, 'Address is required'], trim: true, maxlength: 300 },
    landmark: { type: String, trim: true, maxlength: 120 },
    pincode: { type: String, required: true, match: [/^\d{6}$/, 'Enter a 6-digit pincode'] },
    area: String,
    city: { type: String, default: 'Jaipur' },
    notes: { type: String, trim: true, maxlength: 1000 },

    // operations
    status: { type: String, enum: BOOKING_STAGES, default: 'New', index: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }, // lead tailor
    // the rest of the team on this job, one person per role
    crew: {
      designer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
      measurer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
      delivery: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    },
    estimatedCompletion: Date,
    pickupDate: Date,
    packagingDate: Date,
    deliveryDate: Date,
    deliveredAt: Date,
    quotedPrice: { type: Number, min: 0 },
    priority: { type: String, enum: ['Normal', 'Urgent'], default: 'Normal' },
    internalNotes: { type: String, maxlength: 2000 },
    timeline: { type: [eventSchema], default: [] },
    isSample: { type: Boolean, default: false }, // demo booking — delete when real ones come in
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

// 0–100, derived from the stage — handy for progress bars.
bookingSchema.virtual('progress').get(function progress() {
  if (this.status === 'Cancelled') return 0;
  const i = BOOKING_STAGES.indexOf(this.status);
  return Math.round((i / (BOOKING_STAGES.length - 2)) * 100);
});

bookingSchema.pre('validate', async function makeCode(next) {
  if (this.code) return next();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    const code = `KT-${Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')}`;
    // eslint-disable-next-line no-await-in-loop
    if (!(await mongoose.models.Booking.exists({ code }))) {
      this.code = code;
      break;
    }
  }
  next();
});

export default mongoose.model('Booking', bookingSchema);
