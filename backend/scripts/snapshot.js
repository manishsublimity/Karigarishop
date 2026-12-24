// Website content snapshot — so a brand-new database (e.g. a fresh MongoDB Atlas cluster on the live
// server) starts with exactly the shop you built locally, with no manual import.
//
//   npm run db:export   → writes backend/seed-data/data.json + copies backend/uploads into seed-data/uploads
//   (server start)      → importSnapshot(): if the database has no products and no page content yet,
//                          loads seed-data/data.json; and copies any missing photos into backend/uploads.
//
// Only shop content is exported. Personal data (users, orders, bookings, consultations, messages,
// subscribers, activity log) never goes into the snapshot — the admin user comes from ADMIN_EMAIL /
// ADMIN_PASSWORD in .env.
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { UPLOAD_DIR } from '../config/cloudinary.js';

const { EJSON } = mongoose.mongo.BSON;
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SEED_DIR = path.resolve(HERE, '../seed-data');
const DATA_FILE = path.join(SEED_DIR, 'data.json');
const SEED_UPLOADS = path.join(SEED_DIR, 'uploads');

const COLLECTIONS = ['products', 'categories', 'contents', 'settings', 'reels', 'testimonials', 'redirects', 'roles'];

const exists = (p) => fs.access(p).then(() => true, () => false);

async function copyMissing(from, to) {
  if (!(await exists(from))) return 0;
  await fs.mkdir(to, { recursive: true });
  let n = 0;
  for (const name of await fs.readdir(from)) {
    const dest = path.join(to, name);
    if (!(await exists(dest))) { await fs.copyFile(path.join(from, name), dest); n += 1; }
  }
  return n;
}

/** Called on every server start, right after the database connects. */
export async function importSnapshot() {
  const copied = await copyMissing(SEED_UPLOADS, UPLOAD_DIR);
  if (copied) console.log(`Snapshot: copied ${copied} photos into uploads/`);
  if (!(await exists(DATA_FILE))) return;
  const db = mongoose.connection.db;
  const [products, contents] = await Promise.all([db.collection('products').countDocuments(), db.collection('contents').countDocuments()]);
  if (products || contents) return; // database already has a shop — never overwrite it
  const data = EJSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
  for (const name of COLLECTIONS) {
    const docs = data[name] || [];
    if (!docs.length) continue;
    await db.collection(name).deleteMany({}); // e.g. default settings / roles made a moment earlier
    await db.collection(name).insertMany(docs, { ordered: false });
    console.log(`Snapshot: ${name} ← ${docs.length}`);
  }
}

async function exportSnapshot() {
  const { default: connectDB } = await import('../config/db.js');
  await connectDB();
  const db = mongoose.connection.db;
  const data = { exportedAt: new Date().toISOString() };
  for (const name of COLLECTIONS) data[name] = await db.collection(name).find({}).toArray();
  await fs.mkdir(SEED_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, EJSON.stringify(data, null, 1, { relaxed: false }));
  const photos = await copyMissing(UPLOAD_DIR, SEED_UPLOADS);
  console.log(COLLECTIONS.map((n) => `${n}: ${data[n].length}`).join(' · '));
  console.log(`Saved ${path.relative(process.cwd(), DATA_FILE)} and ${photos} new photos in seed-data/uploads`);
  await mongoose.disconnect();
}

if (process.argv[2] === 'export') exportSnapshot().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
