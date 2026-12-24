// Inserts demo catalogue (images from Unsplash, free licence) when the store has no products.
// Enabled with SEED_DEMO=true in backend/.env. Safe to leave on: it never runs if products exist.
import Product from '../models/Product.js';

const BASE = (id) => `https://images.unsplash.com/photo-${id}?w=1000&h=1250&q=80&auto=format&fit=crop`;
const img = (id) => ({ url: BASE(id), public_id: `seed:${id}` });
// Close-up crops of the SAME photo (Unsplash/imgix focal-point zoom) — genuine detail views of the piece.
const DETAILS = [
  { key: 'top', y: 0.3 },
  { key: 'bottom', y: 0.72 },
];
export const demoGallery = (id) => [
  img(id),
  ...DETAILS.map((d) => ({ url: `${BASE(id)}&crop=focalpoint&fp-x=0.5&fp-y=${d.y}&fp-z=1.9`, public_id: `seed:${id}:${d.key}` })),
];

const I = {
  blueSuit: '1594938298603-c8148c4dae35',
  blackSuit: '1507679799987-c73779587ccf',
  navyOutdoor: '1617137968427-85924c800a22',
  darkBlazer: '1598808503746-f34c53b9323e',
  blueSuit2: '1617137984095-74e4e5e3613f',
  tuxRack: '1600091166971-7f9faad6c1e2',
  greyBlazer: '1555069519-127aadedf1ee',
  checkBlazer: '1592878904946-b3cd8ae243d0',
  blueShirt: '1620012253295-c15cc3e65df4',
  foldedShirts: '1602810318383-e386cc2a3ccf',
  denimShirt: '1596755094514-f87e34085b2c',
  shirtChair: '1558171813-4c088753af8f',
  redSaree: '1610030469983-98e550d6193c',
  pinkSaree: '1617627143750-d86bc21e42bb',
  ivoryEthnic: '1583391733956-3750e0ff4e8b',
  greenEthnic: '1597983073493-88cd35cf93b0',
  tealDress: '1609357605129-26f69add5d6e',
  redGown: '1612336307429-8a898d10e223',
  redDress: '1595777457583-95e059d581b8',
  maroonDress: '1585487000160-6ebcfceb0d03',
  floralDress: '1563178406-4cdc2923acbc',
  jewellery: '1606760227091-3dd870d97f1d',
};

const S = (pairs) => Object.entries(pairs).map(([size, stock]) => ({ size, stock }));

const PRODUCTS = [
  { name: 'Royal Navy 3 Piece Suit', category: 'Men', subCategory: '3 Piece Suit', price: 7500, mrp: 9500, fabric: 'Italian wool blend', color: 'Navy', images: [I.blueSuit, I.blueSuit2], sizes: S({ S: 4, M: 8, L: 6, XL: 3 }), isFeatured: true },
  { name: 'Midnight Black Tuxedo', category: 'Men', subCategory: 'Tuxedo', price: 8900, mrp: 11000, fabric: 'Poly-viscose with satin lapel', color: 'Black', images: [I.blackSuit, I.tuxRack], sizes: S({ M: 5, L: 4, XL: 2 }), isFeatured: true },
  { name: 'Classic Navy Two Piece Suit', category: 'Men', subCategory: '2 Piece Suit', price: 6500, fabric: 'Terry rayon', color: 'Navy', images: [I.navyOutdoor, I.blueSuit], sizes: S({ S: 3, M: 6, L: 6, XL: 4, XXL: 2 }) },
  { name: 'Charcoal Bandhgala Blazer', category: 'Men', subCategory: 'Bandhgala', price: 5500, mrp: 6500, fabric: 'Textured suiting', color: 'Charcoal', images: [I.darkBlazer, I.greyBlazer], sizes: S({ M: 3, L: 2, XL: 1 }), isFeatured: true },
  { name: 'Heritage Check Blazer', category: 'Men', subCategory: 'Blazer', price: 4800, fabric: 'Wool blend check', color: 'Navy check', images: [I.checkBlazer, I.greyBlazer], sizes: S({ M: 5, L: 5, XL: 3 }) },
  { name: 'Stone Grey Tailored Blazer', category: 'Men', subCategory: 'Blazer', price: 4500, mrp: 5200, fabric: 'Linen blend', color: 'Grey', images: [I.greyBlazer, I.checkBlazer], sizes: S({ S: 2, M: 4, L: 4 }) },
  { name: 'Sky Blue Formal Shirt', category: 'Men', subCategory: 'Shirt', price: 1800, mrp: 2200, fabric: 'Giza cotton', color: 'Sky blue', images: [I.blueShirt, I.foldedShirts], sizes: S({ S: 10, M: 12, L: 12, XL: 8 }) },
  { name: 'Chambray Everyday Shirt', category: 'Men', subCategory: 'Shirt', price: 1600, fabric: 'Chambray cotton', color: 'Indigo', images: [I.denimShirt, I.shirtChair], sizes: S({ M: 0, L: 0 }) },
  { name: 'Crimson Silk Saree', category: 'Women', subCategory: 'Saree', price: 6900, mrp: 8500, fabric: 'Pure silk with zari border', color: 'Crimson', images: [I.redSaree, I.pinkSaree], sizes: S({ 'Free Size': 7 }), isFeatured: true },
  { name: 'Blush Pink Banarasi Saree', category: 'Women', subCategory: 'Saree', price: 7800, fabric: 'Banarasi silk', color: 'Blush pink', images: [I.pinkSaree, I.redSaree], sizes: S({ 'Free Size': 4 }), isFeatured: true },
  { name: 'Ivory Hand-Embroidered Anarkali', category: 'Women', subCategory: 'Anarkali', price: 8200, mrp: 9900, fabric: 'Georgette, hand embroidery', color: 'Ivory', images: [I.ivoryEthnic, I.greenEthnic], sizes: S({ S: 3, M: 4, L: 3, Custom: 10 }), isFeatured: true },
  { name: 'Emerald Kurta Set', category: 'Women', subCategory: 'Kurta Set', price: 3900, fabric: 'Chanderi silk', color: 'Emerald', images: [I.greenEthnic, I.ivoryEthnic], sizes: S({ XS: 2, S: 5, M: 6, L: 4 }) },
  { name: 'Teal Flow Maxi Dress', category: 'Women', subCategory: 'Dress', price: 3200, mrp: 3900, fabric: 'Crepe', color: 'Teal', images: [I.tealDress, I.floralDress], sizes: S({ XS: 3, S: 6, M: 6, L: 3 }) },
  { name: 'Scarlet Evening Gown', category: 'Women', subCategory: 'Gown', price: 9500, fabric: 'Satin crepe', color: 'Scarlet', images: [I.redGown, I.redDress], sizes: S({ S: 2, M: 2, Custom: 5 }), isFeatured: true },
  { name: 'Ruby Flare Dress', category: 'Women', subCategory: 'Dress', price: 3600, fabric: 'Chiffon', color: 'Ruby red', images: [I.redDress, I.redGown], sizes: S({ S: 4, M: 4, L: 2 }) },
  { name: 'Mulberry Midi Dress', category: 'Women', subCategory: 'Dress', price: 2800, mrp: 3400, fabric: 'Cotton linen', color: 'Mulberry', images: [I.maroonDress, I.floralDress], sizes: S({ S: 5, M: 5, L: 5 }) },
  { name: 'Garden Floral Sundress', category: 'Women', subCategory: 'Dress', price: 2400, fabric: 'Printed cotton', color: 'Blue floral', images: [I.floralDress, I.tealDress], sizes: S({ XS: 4, S: 6, M: 6 }) },
  { name: 'Heritage Kundan Jewellery Set', category: 'Accessories', subCategory: 'Jewellery', price: 4200, mrp: 5000, fabric: 'Kundan, gold-plated', color: 'Gold', images: [I.jewellery, I.redSaree], sizes: S({ 'Free Size': 6 }) },
];

const DESCRIPTION = (p) =>
  `${p.name} — crafted in our Karigari studio from ${p.fabric.toLowerCase()}. Finished by hand, with attention to every seam, so it sits right from the first wear.\n\nNeed a different fit? Choose "Custom" where available or book a tailoring appointment and we'll make it to your measurements.`;

export async function seedDemoProducts() {
  // exact count: estimatedDocumentCount can read 0 after an unclean (nodemon) restart and re-seed
  if (await Product.countDocuments()) return;
  for (const [i, p] of PRODUCTS.entries()) {
    // eslint-disable-next-line no-await-in-loop
    await Product.create({
      ...p,
      description: DESCRIPTION(p),
      // Full shot + two close-ups of the same photo. (The other photo in p.images is a different
      // garment, so it's not used — it would show another product.)
      images: demoGallery(p.images[0]),
      sold: (PRODUCTS.length - i) * 3,
    });
  }
  console.log(`Seeded ${PRODUCTS.length} demo products`);
}
