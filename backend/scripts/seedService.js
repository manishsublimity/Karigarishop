// Demo content for the tailoring service. Runs only with SEED_DEMO=true and only when empty.
import Setting from '../models/Setting.js';
import Testimonial from '../models/Testimonial.js';

const SAMPLE_TESTIMONIALS = [
  { name: 'Sample review', location: 'Jaipur', rating: 5, text: 'This is a sample testimonial. Replace it with a real customer review from Admin → Testimonials.' },
  { name: 'Sample review', location: 'Jaipur', rating: 5, text: 'Sample: add what your customers say about the doorstep visit, fitting and delivery.' },
  { name: 'Sample review', location: 'Jaipur', rating: 4, text: 'Sample: real reviews with the customer’s name and area build the most trust.' },
];

const vid = (path) => ({ url: `https://videos.pexels.com/video-files/${path}.mp4`, public_id: 'url:video', kind: 'file' });
const vposter = (id) => ({ url: `https://images.pexels.com/videos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=600`, public_id: 'url:poster' });

// More demo reviews so the layout can be previewed. Marked isSample → shown with a "Demo" label in
// development and NEVER served in production. Replace with real customer reviews in Admin → Testimonials.
const MORE_TESTIMONIALS = [
  { name: 'Demo customer', location: 'Malviya Nagar', rating: 5, text: 'Example review: the tailor came home on the exact slot, took measurements in 15 minutes and picked up my fabric. The blouse fit perfectly at the first trial.' },
  { name: 'Demo customer', location: 'Vaishali Nagar', rating: 5, text: 'Example review: got my sherwani altered and a kurta stitched for my brother’s wedding — tracked every stage online and it was delivered two days early.' },
  { name: 'Demo customer', location: 'C-Scheme', rating: 5, text: 'Example review: the designer consultation on WhatsApp helped me finalise my lehenga design. Loved the finishing and the packaging.' },
  { name: 'Demo customer', location: 'Mansarovar', rating: 4, text: 'Example review: ordered a ready-made kurta set and asked for a custom length — they adjusted it without any fuss.' },
  { name: 'Demo customer', location: 'Raja Park', rating: 5, text: 'Example review: kids’ festive outfits for Diwali, measured at home in the evening. Both kids loved them!' },
  { name: 'Demo customer', location: 'Jawahar Nagar', rating: 5, text: 'Example review: my office suits now fit like they were made for me — because they were. Doorstep delivery was a bonus.' },
];
const VIDEO_TESTIMONIALS = [
  { name: 'Demo video review', location: 'Jaipur', rating: 5, text: 'Example video testimonial — upload a real customer video in Admin → Testimonials.', video: vid('8491606/8491606-sd_540_960_25fps'), photo: vposter(8491606) },
  { name: 'Demo video review', location: 'Jaipur', rating: 5, text: 'Example video testimonial — upload a real customer video in Admin → Testimonials.', video: vid('8491605/8491605-sd_540_960_25fps'), photo: vposter(8491605) },
  { name: 'Demo video review', location: 'Jaipur', rating: 5, text: 'Example video testimonial — upload a real customer video in Admin → Testimonials.', video: vid('9346285/9346285-sd_540_960_24fps'), photo: vposter(9346285) },
];

// Demo reels — styling clips (Pexels, free licence) linked to the closest product. isSample → dev only.
const DEMO_REELS = [
  { title: 'Black saree, party ready', badge: 'Trending', video: vid('36520408/15485816_1080_1920_100fps'), poster: vposter(36520408), product: 'Black Party Saree' },
  { title: 'The groom’s sherwani edit', badge: 'Viral', video: vid('9346290/9346290-sd_540_960_24fps'), poster: vposter(9346290), product: 'Rose Pink Zardozi Sherwani' },
  { title: 'Anarkali in motion', badge: 'Most loved', video: vid('8491515/8491515-sd_540_960_25fps'), poster: vposter(8491515), product: 'Ivory Hand-Embroidered Anarkali' },
  { title: 'Black-tie, done right', badge: 'Trending', video: vid('40079380/17109627_1440_2560_30fps'), poster: vposter(40079380), product: 'Midnight Black Tuxedo' },
  { title: 'Festive kids, Diwali edition', badge: 'Kids', video: vid('8811072/8811072-sd_540_960_25fps'), poster: vposter(8811072), product: 'Girls Orange Anarkali' },
  { title: 'Street-style weekend', badge: 'New', video: vid('7681932/7681932-sd_540_960_25fps'), poster: vposter(7681932), product: 'Denim Co-ord Set' },
  { title: 'Inside the Karigari studio', badge: 'Behind the seams', video: vid('6459967/6459967-sd_540_960_30fps'), poster: vposter(6459967), product: null },
];

export async function seedContentV2() {
  const claimed = await Setting.findOneAndUpdate({ key: 'site', contentV2Seeded: { $ne: true } }, { $set: { contentV2Seeded: true } }, { strict: false });
  if (!claimed) return;
  const { default: Reel } = await import('../models/Reel.js');
  const { default: Product } = await import('../models/Product.js');
  const base = await Testimonial.countDocuments();
  await Testimonial.insertMany([
    ...MORE_TESTIMONIALS.map((t, i) => ({ ...t, type: 'text', isSample: true, order: base + i })),
    ...VIDEO_TESTIMONIALS.map((t, i) => ({ ...t, type: 'video', isSample: true, order: i - 10 })),
  ]);
  if (!(await Reel.countDocuments())) {
    for (const [i, r] of DEMO_REELS.entries()) {
      // eslint-disable-next-line no-await-in-loop
      const p = r.product ? await Product.findOne({ name: r.product }, '_id') : null;
      // eslint-disable-next-line no-await-in-loop
      await Reel.create({ ...r, product: p?._id, handle: '@karigari', order: i, isSample: true });
    }
  }
  console.log('Seeded demo reels & testimonials (marked as demo)');
}

// v3: video reviews that look like customer reviews (person on camera, wearing the outfit) instead of styling reels.
const VIDEO_REVIEWS = [
  { name: 'Demo video review', location: 'Malviya Nagar', rating: 5, text: 'Example: “The fitting is perfect — they measured me at home and it was ready before the function.”', video: vid('8491508/8491508-sd_540_960_25fps'), photo: vposter(8491508) },
  { name: 'Demo video review', location: 'C-Scheme', rating: 5, text: 'Example: “My saree blouse finally fits the way I wanted. Loved the finishing.”', video: vid('7184194/7184194-sd_540_960_25fps'), photo: vposter(7184194) },
  { name: 'Demo video review', location: 'Vaishali Nagar', rating: 5, text: 'Example: “Both our outfits for the wedding were stitched by Karigari — matching and on time.”', video: vid('7184212/7184212-sd_540_960_25fps'), photo: vposter(7184212) },
  { name: 'Demo video review', location: 'Mansarovar', rating: 5, text: 'Example: “Booked a home visit for my suits. Easy, quick and the tailor knew exactly what I needed.”', video: vid('7261920/7261920-sd_540_960_25fps'), photo: vposter(7261920) },
  { name: 'Demo video review', location: 'Raja Park', rating: 4, text: 'Example: “The kurta set I ordered online fit well, and they adjusted the length for free at pickup.”', video: vid('8751969/8751969-sd_506_960_24fps'), photo: vposter(8751969) },
];

export async function seedContentV3() {
  const claimed = await Setting.findOneAndUpdate({ key: 'site', contentV3Seeded: { $ne: true } }, { $set: { contentV3Seeded: true } }, { strict: false });
  if (!claimed) return;
  await Testimonial.deleteMany({ isSample: true, type: 'video' });
  await Testimonial.insertMany(VIDEO_REVIEWS.map((t, i) => ({ ...t, type: 'video', isSample: true, order: i - 20 })));
  console.log('Replaced demo video testimonials (marked as demo)');
}

export async function seedServiceDemo() {
  await Setting.get(); // creates the settings document with starter pincodes if missing
  // Atomic claim: if two server processes start at once (nodemon restarts), only one seeds.
  const claimed = await Setting.findOneAndUpdate({ key: 'site', demoTestimonialsSeeded: { $ne: true } }, { $set: { demoTestimonialsSeeded: true } }, { strict: false });
  // countDocuments (exact), not estimatedDocumentCount: the estimate can read 0 after an unclean restart
  if (claimed && !(await Testimonial.countDocuments())) {
    await Testimonial.insertMany(SAMPLE_TESTIMONIALS.map((t, i) => ({ ...t, type: 'text', isSample: true, order: i })));
    console.log('Seeded sample testimonials (marked as samples)');
  }
}
