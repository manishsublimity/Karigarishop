import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// user = customer · admin = owner · tailor / designer = staff who get their own work panel
// user = customer · admin = owner (everything) · manager = runs the shop & bookings (no team / settings)
// designer, tailor, measurer (home visits & pickup), delivery = staff with their own "My tasks" panel
export const ROLES = ['user', 'admin', 'manager', 'designer', 'tailor', 'measurer', 'delivery'];
export const STAFF_ROLES = ['admin', 'manager', 'designer', 'tailor', 'measurer', 'delivery'];
export const ADMIN_ROLES = ['admin', 'manager'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },
    email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Invalid email'] },
    phone: { type: String, trim: true },
    password: { type: String, required: true, minlength: [6, 'Password must be at least 6 characters'], select: false },
    role: { type: String, default: 'user', trim: true }, // 'user', a built-in role, or a custom Role key
    active: { type: Boolean, default: true }, // staff can be switched off without deleting their history
    speciality: { type: String, trim: true, maxlength: 120 }, // e.g. "Blouses & lehengas"
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function matchPassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.signToken = function signToken() {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

userSchema.methods.toPublic = function toPublic() {
  return { _id: this._id, name: this.name, email: this.email, phone: this.phone, role: this.role, active: this.active, speciality: this.speciality };
};

export default mongoose.model('User', userSchema);
