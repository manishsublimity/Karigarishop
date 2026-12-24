// One-time updates (each guarded by a flag on the settings document):
//  1. colours: give every colour a matching swatch (gradients for prints / two-tone)
//  2. runway: add the reference look pieces as real products + store the six looks as editable content
//  3. demo tailoring data (SEED_DEMO only): 2–3 bookings in every stage, consultations in every status
import crypto from 'node:crypto';
import Setting from '../models/Setting.js';
import Product from '../models/Product.js';
import Content from '../models/Content.js';
import Booking, { BOOKING_STAGES } from '../models/Booking.js';
import Consultation, { CONSULT_TOPICS, CONSULT_MODES } from '../models/Consultation.js';
import User from '../models/User.js';

async function claim(flag) {
  return Setting.findOneAndUpdate({ key: 'site', [flag]: { $ne: true } }, { $set: { [flag]: true } }, { strict: false });
}

/* ---------------- 1. colour swatches ---------------- */
const BASE = {
  black: '#111111', white: '#ffffff', ivory: '#f4efe2', cream: '#f3e9d2', beige: '#d8c3a0', tan: '#c49a6c', brown: '#6e4a2e',
  red: '#c0262d', crimson: '#a4161a', scarlet: '#d0312d', ruby: '#9b111e', maroon: '#6d1a24', burgundy: '#6b1d2f', mulberry: '#7a2048', wine: '#5e1224',
  pink: '#e48aa6', rose: '#e07a95', blush: '#f2c4c8', candy: '#f38bb5', coral: '#f0806a', mauve: '#b784a7', peach: '#f6b08a',
  orange: '#e8792b', saffron: '#f4a020', rust: '#b7472a', mustard: '#d4a017', yellow: '#f0c83c', gold: '#c9a14a',
  green: '#2f8a4c', emerald: '#1f7a55', olive: '#6b6b2c', sage: '#9caf88', mint: '#a8e0c4', pistachio: '#b4d39a', teal: '#1f7a7a',
  turquoise: '#36b5b0', aqua: '#4cc4d0', sky: '#7cc3ea', blue: '#2a5cc4', cobalt: '#1f4fbf', royal: '#2342a8', sapphire: '#1d3f91', indigo: '#33337a', navy: '#1d2a4d',
  purple: '#6d3a99', violet: '#7c4bc0', lavender: '#b9a5dc', grey: '#8a8a8a', gray: '#8a8a8a', charcoal: '#3c3c3c', silver: '#c0c0c0', pastel: '#cfe3e6',
};
const PRINT = { floral: '#e9a6b6', leopard: '#c08a3e', plaid: '#a43a2f', check: '#c9c9c9', stripe: '#d9d9d9' };
function swatch(name) {
  const words = name.toLowerCase().split(/[\s&/,-]+/).filter(Boolean);
  if (/multi|bright/.test(name.toLowerCase())) return 'linear-gradient(135deg,#e8792b,#c0262d,#2a5cc4,#2f8a4c)';
  const cols = words.map((w) => BASE[w]).filter(Boolean);
  const print = words.map((w) => PRINT[w]).find(Boolean);
  if (cols.length >= 2) return `linear-gradient(135deg,${cols[0]} 50%,${cols[1]} 50%)`;
  if (cols.length === 1 && print) return `linear-gradient(135deg,${cols[0]} 55%,${print} 55%)`;
  if (cols.length === 1) return cols[0];
  if (print) return `linear-gradient(135deg,${print},#f6dfe4)`;
  return null;
}

export async function fixColourSwatches() {
  if (!(await claim('v6Colours'))) return;
  const s = await Setting.get();
  const used = new Set((await Product.distinct('color')).map((c) => String(c).toLowerCase()));
  s.colors = (s.colors || []).map((c) => {
    if (c.hex && c.hex !== '#cccccc') return c;
    const hex = swatch(c.name);
    return hex ? { name: c.name, hex } : used.has(c.name.toLowerCase()) ? { name: c.name, hex: 'linear-gradient(135deg,#d8c3a0,#8a8a8a)' } : null;
  }).filter(Boolean);
  await s.save();
  console.log('Colour swatches updated');
}

/* ---------------- 2. runway looks as real products ---------------- */
const A = 'https://reel-ref-try-the-look.vercel.app/assets/';
const PIECES = {
  tshirt: { name: 'Essential White Tee', cat: 'Men', sub: 'T-Shirt', price: 999, mrp: 1299, color: 'White', fabric: 'Cotton', desc: 'A heavyweight cotton tee with a relaxed, dropped shoulder. The base layer of every runway look.' },
  sweatshirt: { name: 'Burgundy Crew Sweatshirt', cat: 'Men', sub: 'Sweatshirt', price: 1899, mrp: 2399, color: 'Burgundy', fabric: 'Cotton', desc: 'Brushed-back fleece crew neck in a deep burgundy. Ribbed cuffs and hem.' },
  'sweatshirt-plus': { name: 'Olive Knit Sweatshirt', cat: 'Men', sub: 'Sweatshirt', price: 2199, mrp: 2699, color: 'Olive', fabric: 'Cotton', desc: 'A textured olive knit with a soft hand — layer it over a tee.' },
  hoodie: { name: 'Grey Pullover Hoodie', cat: 'Men', sub: 'Hoodie', price: 2299, mrp: 2799, color: 'Grey', fabric: 'Cotton', desc: 'Classic grey marl hoodie with a kangaroo pocket and a lined hood.' },
  'hoodie-black': { name: 'Black Pullover Hoodie', cat: 'Men', sub: 'Hoodie', price: 2299, mrp: 2799, color: 'Black', fabric: 'Cotton', desc: 'An all-black hoodie in heavyweight fleece. Easy, everyday, everything goes with it.' },
  'tatum-5-orbit': { name: 'Court Runner Sneakers', cat: 'Accessories', sub: 'Sneakers', price: 3499, mrp: 4299, color: 'White', fabric: '', desc: 'Low-profile court sneakers with a cushioned sole.', shoe: true },
  'tatum-5-orbit-copy': { name: 'Retro High-top Sneakers', cat: 'Accessories', sub: 'Sneakers', price: 3999, mrp: 4799, color: 'Black & white', fabric: '', desc: 'Retro-inspired high-tops with a padded collar.', shoe: true },
  'air-jordan-12-retro-copy': { name: 'Street Low Sneakers', cat: 'Accessories', sub: 'Sneakers', price: 3299, mrp: 3999, color: 'Black', fabric: '', desc: 'Everyday low-top sneakers with a grippy rubber sole.', shoe: true },
};
const LOOKS = [
  { name: 'The City Edit', m: 1, pieces: ['tatum-5-orbit-copy', 'tshirt', 'sweatshirt'], pins: [[47, 27], [48, 58], [45, 96]] },
  { name: 'Gallery Opening', m: 5, pieces: ['tatum-5-orbit', 'hoodie-black', 'tshirt'], pins: [[50, 28], [48, 58], [45, 88]] },
  { name: 'Gallery Opening', m: 4, pieces: ['sweatshirt-plus', 'tatum-5-orbit', 'tshirt'], pins: [[50, 28], [48, 58], [45, 88]] },
  { name: 'Studio Day', m: 6, pieces: ['hoodie-black', 'tatum-5-orbit-copy', 'tshirt'], pins: [[50, 28], [48, 58], [45, 88]] },
  { name: 'Studio Day', m: 3, pieces: ['sweatshirt', 'tatum-5-orbit', 'tshirt'], pins: [[50, 28], [48, 58], [45, 88]] },
  { name: 'Studio Day', m: 2, pieces: ['hoodie', 'air-jordan-12-retro-copy', 'tshirt'], pins: [[50, 28], [48, 58], [45, 88]] },
];

export async function seedRunwayLooks() {
  if (!(await claim('v6Runway'))) return;
  const ids = {};
  for (const [key, p] of Object.entries(PIECES)) {
    // eslint-disable-next-line no-await-in-loop
    let doc = await Product.findOne({ sku: `RW-${key}` });
    if (!doc) {
      // eslint-disable-next-line no-await-in-loop
      doc = await Product.create({
        name: p.name, sku: `RW-${key}`, description: p.desc, price: p.price, mrp: p.mrp, category: p.cat, subCategory: p.sub, color: p.color, fabric: p.fabric || undefined,
        images: [{ url: `${A}source-${key}.webp`, public_id: `url:rw-${key}` }],
        sizes: p.shoe ? [{ size: 'Free Size', stock: 12 }] : [{ size: 'S', stock: 8 }, { size: 'M', stock: 12 }, { size: 'L', stock: 12 }, { size: 'XL', stock: 6 }],
        isNewArrival: true, onRunway: true, isActive: true,
      });
    }
    ids[key] = String(doc._id);
  }
  const looks = LOOKS.map((L) => ({
    name: L.name,
    image: `${A}model-${L.m}-640.webp`,
    imageLarge: `${A}original-look-${L.m}.webp`,
    pieces: L.pieces.map((k, i) => ({ product: ids[k], x: L.pins[i][0], y: L.pins[i][1] })),
  }));
  const doc = await Content.findOne({ key: 'home' });
  const data = doc?.data || {};
  if (!data.hero?.looks?.length) {
    data.hero = { ...(data.hero || {}), looks };
    await Content.findOneAndUpdate({ key: 'home' }, { $set: { data } }, { upsert: true, setDefaultsOnInsert: true });
  }
  console.log('Runway looks linked to products');
}

/* ---------------- 3. demo tailoring data ---------------- */
const NAMES = ['Priya Sharma', 'Rahul Mehta', 'Anjali Gupta', 'Vikram Singh', 'Neha Agarwal', 'Arjun Rathore', 'Kavya Jain', 'Rohit Khandelwal', 'Sneha Saxena', 'Aditya Joshi', 'Pooja Verma', 'Karan Malhotra', 'Isha Bansal', 'Manish Goyal', 'Ritika Kapoor'];
const GARMENTS = { Women: ['Blouse', 'Lehenga', 'Suit / Kurti', 'Anarkali', 'Gown / Dress'], Men: ['Sherwani', 'Suit / Blazer', 'Kurta / Pathani', 'Shirt'], Kids: ['Girls lehenga / frock', 'Boys kurta set'] };

async function demoStaff() {
  const want = [
    { role: 'designer', name: 'Demo Designer', speciality: 'Bridal & occasion wear' },
    { role: 'measurer', name: 'Demo Measurement', speciality: 'Home visits — west Jaipur' },
    { role: 'delivery', name: 'Demo Delivery', speciality: 'Pickups & drops' },
    { role: 'tailor', name: 'Demo Tailor 2', speciality: 'Sherwanis & suits' },
  ];
  const out = { tailor: await User.find({ role: 'tailor', active: true }).limit(3) };
  for (const w of want) {
    const email = `demo.${w.role}${w.name.endsWith('2') ? '2' : ''}@karigari.local`;
    // eslint-disable-next-line no-await-in-loop
    let u = await User.findOne({ email });
    // eslint-disable-next-line no-await-in-loop
    if (!u) u = await User.create({ ...w, email, phone: '9000000000', password: crypto.randomBytes(12).toString('hex') });
    (out[w.role] ||= []).push(u);
  }
  out.tailor = await User.find({ role: 'tailor', active: true }).limit(3);
  return out;
}

export async function seedDemoTailoring() {
  if (!(await claim('v6DemoTailoring'))) return;
  const s = await Setting.get();
  const areas = s.pincodes.filter((p) => p.active);
  if (!areas.length) return;
  const team = await demoStaff();
  const day = 864e5;
  const stages = BOOKING_STAGES;
  let n = 0;
  for (const stage of stages) {
    const count = stage === 'Cancelled' ? 1 : stage === 'New' ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const who = ['Women', 'Men', 'Kids'][n % 3];
      const area = areas[n % areas.length];
      const idx = stages.indexOf(stage);
      const visit = new Date(Date.now() + (idx <= 1 ? (i + 1) : -(idx * 2 + i)) * day);
      const past = stages.slice(0, Math.max(1, Math.min(idx + 1, stages.length - 1)));
      const tailor = idx >= 2 && stage !== 'Cancelled' ? team.tailor[n % team.tailor.length] : null;
      const eta = idx >= 3 && idx < 8 ? new Date(Date.now() + (stage === 'In stitching' && i === 1 ? -2 : 5 - idx) * day) : undefined;
      // eslint-disable-next-line no-await-in-loop
      await Booking.create({
        name: NAMES[n % NAMES.length], phone: `98${String(29000000 + n * 1371).padStart(8, '0')}`, email: '',
        forWhom: who, garment: GARMENTS[who][n % GARMENTS[who].length], quantity: 1 + (n % 2),
        fabric: n % 2 ? 'have' : 'need', design: n % 3 ? 'have' : 'need', measurement: 'visit',
        date: visit, timeSlot: s.timeSlots[n % s.timeSlots.length], address: `${12 + n}, ${['Shanti Path', 'Gandhi Nagar', 'Sector 5', 'Lane 3'][n % 4]}`,
        pincode: area.pincode, area: area.area, city: s.city, notes: n % 3 === 0 ? 'Wedding in two weeks — please prioritise.' : '',
        status: stage, priority: n % 5 === 0 ? 'Urgent' : 'Normal',
        assignedTo: tailor?._id,
        crew: idx >= 2 && stage !== 'Cancelled' ? { designer: team.designer?.[0]?._id, measurer: team.measurer?.[0]?._id, delivery: idx >= 6 ? team.delivery?.[0]?._id : undefined } : {},
        estimatedCompletion: eta, quotedPrice: idx >= 2 ? 1500 + n * 350 : undefined,
        deliveredAt: stage === 'Delivered' ? new Date(Date.now() - i * day) : undefined,
        timeline: past.map((st, k) => ({ status: st, note: k === 0 ? 'Booking received' : '', by: k === 0 ? 'Customer' : 'Demo', at: new Date(Date.now() - (past.length - k) * day) })),
        isSample: true,
      });
      n++;
    }
  }
  const cStat = ['New', 'New', 'New', 'Scheduled', 'Scheduled', 'Done', 'Done', 'Closed'];
  for (const [i, status] of cStat.entries()) {
    // eslint-disable-next-line no-await-in-loop
    await Consultation.create({
      name: NAMES[(i + 5) % NAMES.length], phone: `97${String(31000000 + i * 977).padStart(8, '0')}`,
      topic: CONSULT_TOPICS[i % CONSULT_TOPICS.length], mode: CONSULT_MODES[i % CONSULT_MODES.length],
      preferredDate: new Date(Date.now() + (i - 3) * day), timeSlot: s.timeSlots[i % s.timeSlots.length], budget: ['₹5,000–10,000', '₹15,000+', '₹25,000–40,000'][i % 3],
      message: ['I want a pastel lehenga for my sister’s sangeet — need design ideas.', 'Which fabric works best for a summer wedding sherwani?', 'Bridal blouse with heavy back work, can we discuss?', 'My suit is loose at the waist, can it be altered?'][i % 4],
      status, assignedTo: status !== 'New' ? team.designer?.[0]?._id : undefined, isSample: true,
    });
  }
  console.log('Seeded demo bookings & consultations (marked as demo)');
}
