import mongoose from 'mongoose';

export const APPOINTMENT_STATUSES = ['New', 'Confirmed', 'Completed', 'Cancelled'];
export const APPOINTMENT_SERVICES = ['Custom Suit', 'Sherwani / Wedding', 'Women Ethnic Wear', 'Alteration', 'Hand Embroidery', 'Other'];

const appointmentSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    phone: { type: String, required: [true, 'Phone is required'], match: [/^\d{10}$/, 'Enter a valid 10-digit phone'] },
    email: { type: String, trim: true, lowercase: true },
    service: { type: String, enum: APPOINTMENT_SERVICES, required: true },
    preferredDate: { type: Date, required: [true, 'Preferred date is required'] },
    mode: { type: String, enum: ['Store visit', 'Home visit'], default: 'Store visit' },
    city: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'New' },
  },
  { timestamps: true }
);

export default mongoose.model('Appointment', appointmentSchema);
