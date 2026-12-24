// Usage: npm run create-admin   (reads ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD from .env)
// Note: the server also runs ensureAdmin() on startup, so this is only needed to promote/reset an account.
import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

export async function ensureAdmin({ promoteExisting = false } = {}) {
  const { ADMIN_NAME = 'Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;

  const user = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (!user) {
    await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
    console.log(`Admin created: ${ADMIN_EMAIL}`);
  } else if (promoteExisting && user.role !== 'admin') {
    user.role = 'admin';
    await user.save();
    console.log(`Existing user ${ADMIN_EMAIL} promoted to admin`);
  }
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env');
    process.exit(1);
  }
  await connectDB();
  await ensureAdmin({ promoteExisting: true });
  await mongoose.disconnect();
  process.exit(0);
}
