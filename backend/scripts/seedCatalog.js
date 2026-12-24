// Catalogue v2 — a full demo range across Men / Women / Kids / Accessories with styles
// (Ethnic, Indo-Western, Western, Formal, Casual, Festive, Wedding, Party) and New / Viral / Popular tags.
// Photos & videos: Pexels (free licence, https://www.pexels.com/license/). Replace with your own shoot any time.
// Runs once (guarded by a flag on the settings document) and only adds products whose names don't exist yet.
import Product from '../models/Product.js';
import Setting from '../models/Setting.js';

const pex = (id) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1000&h=1250&fit=crop`;
const img = (id) => [{ url: pex(id), public_id: `url:pexels-${id}` }];
export const pexVideo = (path) => ({ url: `https://videos.pexels.com/video-files/${path}.mp4`, public_id: `url:pexels-v-${path.split('/')[0]}`, kind: 'file' });

const S = (pairs) => Object.entries(pairs).map(([size, stock]) => ({ size, stock }));
const ADULT = S({ S: 6, M: 9, L: 8, XL: 5, XXL: 3, Custom: 20 });
const WOMEN = S({ XS: 4, S: 8, M: 9, L: 6, XL: 3, Custom: 20 });
const FREE = S({ 'Free Size': 8, Custom: 10 });
const KIDS = S({ XS: 6, S: 8, M: 6 }); // XS 2-4y · S 5-7y · M 8-10y

// [name, category, subCategory, price, mrp, fabric, colour, photo, styles, tags, sizes, video]
const P = [
  // ---------- MEN ----------
  ['Red Festive Cotton Kurta', 'Men', 'Kurta', 1890, 2490, 'Cotton slub', 'Red', 10322690, ['Ethnic', 'Festive'], 'new', ADULT],
  ['Ivory Pathani Kurta Set', 'Men', 'Kurta Set', 2690, 3290, 'Cotton linen', 'Ivory', 17585738, ['Ethnic', 'Festive'], 'popular', ADULT],
  ['Beige Linen Kurta', 'Men', 'Kurta', 1690, 0, 'Pure linen', 'Beige', 28758558, ['Ethnic', 'Casual'], '', ADULT],
  ['Crimson Mandarin Kurta', 'Men', 'Kurta', 2190, 2690, 'Silk blend', 'Crimson', 26984682, ['Ethnic', 'Festive'], 'viral', ADULT],
  ['Rose Pink Zardozi Sherwani', 'Men', 'Sherwani', 18900, 22900, 'Raw silk with zardozi', 'Rose pink', 35542193, ['Ethnic', 'Wedding'], 'viral popular', ADULT, '9346290/9346290-sd_540_960_24fps'],
  ['Crimson Groom Sherwani', 'Men', 'Sherwani', 21500, 25000, 'Velvet with zari work', 'Crimson', 21926994, ['Ethnic', 'Wedding'], 'popular', ADULT],
  ['Emerald Brocade Sherwani', 'Men', 'Sherwani', 16500, 0, 'Banarasi brocade', 'Emerald', 11772527, ['Ethnic', 'Wedding'], 'new', ADULT, '9346285/9346285-sd_540_960_24fps'],
  ['Ivory Wedding Sherwani with Dupatta', 'Men', 'Sherwani', 24900, 28900, 'Silk with resham work', 'Ivory', 37439727, ['Ethnic', 'Wedding'], 'popular viral', ADULT],
  ['Embroidered Jodhpuri Suit', 'Men', 'Jodhpuri', 14500, 17000, 'Jacquard with hand embroidery', 'Cream', 2060241, ['Indo-Western', 'Wedding'], 'popular', ADULT],
  ['Festive Indo-Western Jacket Set', 'Men', 'Indo-Western Set', 8900, 10500, 'Jacquard jacket with kurta', 'Black', 35313434, ['Indo-Western', 'Festive', 'Party'], 'new viral', ADULT],
  ['Blush Draped Indo-Western Set', 'Men', 'Indo-Western Set', 9800, 0, 'Silk blend', 'Blush', 35542180, ['Indo-Western', 'Wedding'], 'new', ADULT],
  ['Monochrome Printed Bandi Set', 'Men', 'Nehru Jacket', 6400, 7200, 'Printed cotton silk', 'Black & white', 17350360, ['Indo-Western', 'Festive'], '', ADULT],
  ['Tobacco Brown Two Piece Suit', 'Men', '2 Piece Suit', 11900, 13900, 'Wool blend', 'Brown', 32798907, ['Formal', 'Western'], 'new', ADULT],
  ['Royal Blue Slim Suit', 'Men', '2 Piece Suit', 10900, 0, 'Poly-viscose', 'Royal blue', 30324800, ['Formal', 'Party'], 'popular', ADULT],
  ['Sky Blue Summer Suit', 'Men', '2 Piece Suit', 9900, 11500, 'Linen blend', 'Sky blue', 20374407, ['Formal', 'Western'], '', ADULT],
  ['Mint Party Suit', 'Men', '2 Piece Suit', 10500, 0, 'Textured suiting', 'Mint', 16129109, ['Party', 'Western'], 'viral', ADULT],
  ['Classic Tailored Blue Suit', 'Men', '3 Piece Suit', 13500, 15900, 'Italian wool blend', 'Blue', 31981426, ['Formal'], '', ADULT],
  ['Pinstripe Formal Shirt', 'Men', 'Shirt', 1990, 2490, 'Cotton poplin', 'Charcoal stripe', 14325513, ['Formal'], 'new', ADULT],
  ['Crisp White Formal Shirt', 'Men', 'Shirt', 1790, 0, 'Giza cotton', 'White', 11753977, ['Formal'], 'popular', ADULT],
  ['Maroon Satin Shirt', 'Men', 'Shirt', 2190, 2590, 'Satin cotton', 'Maroon', 33261967, ['Party', 'Casual'], 'viral', ADULT],
  ['Plaid Flannel Overshirt', 'Men', 'Shirt', 2290, 0, 'Brushed flannel', 'Plaid', 15561984, ['Casual', 'Western'], '', ADULT],
  ['Everyday Oxford Shirt', 'Men', 'Shirt', 1590, 1890, 'Oxford cotton', 'White', 775771, ['Casual', 'Western'], '', ADULT],
  ['Black Leather Biker Jacket', 'Men', 'Jacket', 6900, 8500, 'Genuine leather', 'Black', 15869823, ['Casual', 'Western'], 'new', ADULT],
  ['Grey Wool Overcoat', 'Men', 'Jacket', 8900, 0, 'Wool blend', 'Grey', 9571995, ['Formal', 'Western'], '', ADULT],

  // ---------- WOMEN ----------
  ['Red & Ivory Bridal Lehenga', 'Women', 'Lehenga', 32500, 38000, 'Silk with zari & sequins', 'Red & ivory', 37628619, ['Ethnic', 'Wedding'], 'popular viral', WOMEN],
  ['Pink Floral Lehenga', 'Women', 'Lehenga', 18900, 21900, 'Georgette with thread work', 'Pink', 33343591, ['Ethnic', 'Wedding', 'Festive'], 'new', WOMEN],
  ['Heritage Embroidered Bridal Lehenga', 'Women', 'Lehenga', 45000, 52000, 'Velvet with dabka & zardozi', 'Maroon', 36489477, ['Ethnic', 'Wedding'], 'popular', WOMEN],
  ['Red & Gold Wedding Lehenga', 'Women', 'Lehenga', 38500, 0, 'Raw silk with gota patti', 'Red', 12791932, ['Ethnic', 'Wedding'], 'viral', WOMEN],
  ['Candy Pink Sangeet Lehenga', 'Women', 'Lehenga', 16500, 18500, 'Organza', 'Candy pink', 37628608, ['Festive', 'Party'], 'new', WOMEN],
  ['Pastel Mirror-Work Lehenga', 'Women', 'Lehenga', 14900, 0, 'Chinon with mirror work', 'Pastel', 35637857, ['Festive', 'Party'], '', WOMEN],
  ['Black Party Saree', 'Women', 'Saree', 6900, 8200, 'Georgette with sequin border', 'Black', 36303753, ['Party', 'Ethnic'], 'viral new', FREE],
  ['Cobalt Blue Silk Saree', 'Women', 'Saree', 8900, 0, 'Art silk', 'Cobalt blue', 7176430, ['Ethnic', 'Festive'], '', FREE],
  ['Golden Tissue Saree', 'Women', 'Saree', 9800, 11500, 'Tissue silk', 'Gold', 37054322, ['Ethnic', 'Wedding'], 'popular', FREE],
  ['Floral Printed Saree', 'Women', 'Saree', 3900, 4500, 'Printed chiffon', 'Blue floral', 15553658, ['Casual', 'Ethnic'], '', FREE],
  ['Pre-Draped Concept Saree', 'Women', 'Saree', 7400, 0, 'Crepe with belt', 'Red', 33048506, ['Indo-Western', 'Party'], 'new viral', FREE],
  ['White Chikankari Kurti', 'Women', 'Kurti', 2490, 2990, 'Lucknowi chikankari cotton', 'White', 28512776, ['Ethnic', 'Casual'], 'popular', WOMEN],
  ['Pistachio Chikankari Kurti', 'Women', 'Kurti', 2590, 0, 'Chikankari georgette', 'Pistachio', 28512787, ['Ethnic', 'Casual'], 'new', WOMEN],
  ['Sky Blue Cotton Kurti', 'Women', 'Kurti', 1490, 1790, 'Mul cotton', 'Sky blue', 39287929, ['Casual', 'Ethnic'], '', WOMEN],
  ['Red A-Line Kurti', 'Women', 'Kurti', 1690, 0, 'Rayon', 'Red', 37523793, ['Casual', 'Ethnic'], '', WOMEN],
  ['Sunshine Floral Kurta Set', 'Women', 'Kurta Set', 2890, 3490, 'Printed cotton with dupatta', 'Yellow floral', 30809730, ['Ethnic', 'Festive'], 'viral', WOMEN],
  ['Turquoise Straight Kurta', 'Women', 'Kurta Set', 2290, 0, 'Cotton silk', 'Turquoise', 38641810, ['Ethnic', 'Casual'], '', WOMEN],
  ['Sapphire Satin Dress', 'Women', 'Dress', 4500, 5200, 'Satin', 'Sapphire', 28698706, ['Western', 'Party'], 'new', WOMEN],
  ['Little Black Dress', 'Women', 'Dress', 3900, 0, 'Crepe', 'Black', 29850173, ['Western', 'Party'], 'popular', WOMEN],
  ['Red Cocktail Dress', 'Women', 'Dress', 5600, 6500, 'Satin crepe', 'Red', 36707016, ['Party', 'Western'], 'viral', WOMEN],
  ['Ruby Evening Gown', 'Women', 'Gown', 12900, 14900, 'Satin with drape', 'Ruby red', 39227334, ['Party', 'Western'], 'new', WOMEN],
  ['Blush Tiered Gown', 'Women', 'Gown', 13900, 0, 'Tulle', 'Blush pink', 31604282, ['Party', 'Wedding'], 'popular', WOMEN],
  ['Violet Evening Gown', 'Women', 'Gown', 15500, 17900, 'Sequin georgette', 'Violet', 31589281, ['Party'], 'viral', WOMEN],
  ['Black Maxi Gown', 'Women', 'Gown', 9900, 0, 'Crepe', 'Black', 32335610, ['Party', 'Western'], '', WOMEN],
  ['Scarlet Power Blazer', 'Women', 'Blazer', 5900, 6900, 'Tailored suiting', 'Scarlet', 17896124, ['Formal', 'Western'], 'new', WOMEN],
  ['Tailored Business Suit', 'Women', 'Pant Suit', 9900, 0, 'Wool blend', 'Beige', 24724191, ['Formal', 'Western'], '', WOMEN],
  ['Maroon Top & Denim Set', 'Women', 'Co-ord Set', 2490, 2990, 'Cotton & denim', 'Maroon', 18057071, ['Casual', 'Western'], '', WOMEN],
  ['Denim Co-ord Set', 'Women', 'Co-ord Set', 3490, 0, 'Washed denim', 'Indigo', 34372390, ['Casual', 'Western'], 'viral', WOMEN],
  ['Floral Tunic & Jeans', 'Women', 'Indo-Western Set', 2790, 3290, 'Rayon tunic', 'Floral', 31879665, ['Indo-Western', 'Casual'], 'new', WOMEN],
  ['Boho Fusion Look', 'Women', 'Indo-Western Set', 3200, 0, 'Cotton with oxidised jewellery', 'Grey', 19582343, ['Indo-Western', 'Casual'], '', WOMEN],

  // ---------- KIDS ----------
  ['Girls Festive Lehenga Choli', 'Kids', 'Girls Lehenga', 3490, 3990, 'Silk blend with gota', 'Red & green', 12100636, ['Ethnic', 'Festive'], 'popular', KIDS],
  ['Girls Pattu Pavadai', 'Kids', 'Girls Ethnic', 2990, 0, 'Silk', 'Bright multicolour', 21050157, ['Ethnic', 'Festive'], 'new', KIDS],
  ['Girls Pink Saree Set', 'Kids', 'Girls Ethnic', 2690, 2990, 'Art silk', 'Pink', 18730647, ['Ethnic', 'Festive'], '', KIDS],
  ['Girls Orange Anarkali', 'Kids', 'Girls Ethnic', 2490, 0, 'Georgette', 'Orange', 9323161, ['Ethnic', 'Festive'], 'viral', KIDS, '8811072/8811072-sd_540_960_25fps'],
  ['Boys Kashmiri Embroidered Set', 'Kids', 'Boys Kurta', 2890, 3290, 'Wool blend with aari work', 'Multicolour', 34976587, ['Ethnic', 'Festive'], 'new', KIDS],
  ['Boys Safa & Sherwani Set', 'Kids', 'Boys Sherwani', 4290, 4990, 'Brocade', 'Yellow', 18316340, ['Ethnic', 'Wedding'], 'popular', KIDS],
  ['Boys Festive Kurta Pyjama', 'Kids', 'Boys Kurta', 1890, 0, 'Cotton silk', 'Red & white', 17015459, ['Ethnic', 'Festive'], '', KIDS],
  ['Boys White Kurta Set', 'Kids', 'Boys Kurta', 1690, 1990, 'Cotton', 'White', 35259283, ['Ethnic', 'Festive'], '', KIDS],
  ['Baby Yellow Kurta', 'Kids', 'Infant', 1290, 0, 'Soft mul cotton', 'Yellow', 38371446, ['Ethnic', 'Casual'], 'new', KIDS],
  ['Girls Floral Party Dress', 'Kids', 'Girls Dress', 1990, 2390, 'Cotton with floral print', 'Floral', 15359602, ['Western', 'Party'], 'viral', KIDS],
  ['Girls Sunshine Dress', 'Kids', 'Girls Dress', 1790, 0, 'Cotton', 'Yellow', 15359689, ['Western', 'Casual'], '', KIDS],
  ['Boys Street Style Set', 'Kids', 'Boys Western', 1990, 2290, 'Cotton twill', 'Beige', 38727862, ['Western', 'Casual'], 'new', KIDS],
  ['Boys Colour Pop Outfit', 'Kids', 'Boys Western', 2190, 0, 'Cotton', 'Multicolour', 18472915, ['Western', 'Casual', 'Party'], '', KIDS],
  ['Kids Formal Twin Set', 'Kids', 'Boys Western', 3990, 4590, 'Suiting & satin', 'Navy & white', 39372988, ['Formal', 'Party'], 'popular', KIDS],

  // ---------- ACCESSORIES ----------
  ['Burgundy Zari Juttis', 'Accessories', 'Juttis', 1890, 2290, 'Leather with zari embroidery', 'Burgundy', 29761842, ['Ethnic', 'Wedding'], 'popular', S({ 'Free Size': 12 })],
  ['Mustard Embroidered Juttis', 'Accessories', 'Juttis', 1590, 0, 'Leather with thread work', 'Mustard', 37696560, ['Ethnic', 'Festive'], 'new', S({ 'Free Size': 10 })],
  ['Classic Jaisalmer Mojaris', 'Accessories', 'Juttis', 1790, 1990, 'Hand-stitched leather', 'Tan', 13013630, ['Ethnic'], '', S({ 'Free Size': 10 })],
];

// Extra tags / styles for the original 18 demo products (matched by name)
const LEGACY = {
  'Royal Navy 3 Piece Suit': { styles: ['Formal', 'Wedding'], tags: 'popular' },
  'Midnight Black Tuxedo': { styles: ['Formal', 'Party'], tags: 'popular viral', video: '40079380/17109627_1440_2560_30fps' },
  'Classic Navy Two Piece Suit': { styles: ['Formal'] },
  'Charcoal Bandhgala Blazer': { styles: ['Indo-Western', 'Formal'], tags: 'popular' },
  'Heritage Check Blazer': { styles: ['Formal', 'Western'] },
  'Stone Grey Tailored Blazer': { styles: ['Formal', 'Western'] },
  'Sky Blue Formal Shirt': { styles: ['Formal'] },
  'Chambray Everyday Shirt': { styles: ['Casual', 'Western'] },
  'Crimson Silk Saree': { styles: ['Ethnic', 'Wedding'], tags: 'popular' },
  'Blush Pink Banarasi Saree': { styles: ['Ethnic', 'Festive'], tags: 'popular' },
  'Ivory Hand-Embroidered Anarkali': { styles: ['Ethnic', 'Festive'], tags: 'popular viral', video: '8491515/8491515-sd_540_960_25fps' },
  'Emerald Kurta Set': { styles: ['Ethnic', 'Casual'] },
  'Teal Flow Maxi Dress': { styles: ['Western', 'Casual'] },
  'Scarlet Evening Gown': { styles: ['Party', 'Western'], tags: 'popular' },
  'Ruby Flare Dress': { styles: ['Party', 'Western'] },
  'Mulberry Midi Dress': { styles: ['Western', 'Casual'] },
  'Garden Floral Sundress': { styles: ['Western', 'Casual'] },
  'Heritage Kundan Jewellery Set': { styles: ['Ethnic', 'Wedding'] },
};

const flags = (tags = '') => ({ isNewArrival: tags.includes('new'), isViral: tags.includes('viral'), isFeatured: tags.includes('popular') });

const DESCRIPTION = (name, fabric, styles) =>
  `${name} — made in the Karigari studio from ${fabric.toLowerCase()}. ${styles.length ? `Perfect for ${styles.map((s) => s.toLowerCase()).join(', ')} occasions. ` : ''}Finished by hand, with attention to every seam, so it sits right from the first wear.\n\nWant it in your exact size, a different colour or with changes to the design? Choose "Custom" or book a home visit — our tailor will measure you and make it for you.`;

// v3 — professional studio shots on white backgrounds (Pexels). The first eight walk the home-page runway.
const STUDIO = [
  ['Mustard Gota Anarkali Suit', 'Women', 'Anarkali', 6900, 7900, 'Georgette with gota patti', 'Mustard', 8771006, ['Ethnic', 'Festive'], 'runway popular new', WOMEN],
  ['Saffron Kurta with Safa', 'Men', 'Kurta Set', 4900, 5600, 'Cotton silk with bandhej safa', 'Saffron', 8770944, ['Ethnic', 'Wedding', 'Festive'], 'runway popular viral', ADULT],
  ['Blush Pink Anarkali Dress', 'Women', 'Anarkali', 5900, 0, 'Chanderi with thread work', 'Blush pink', 20110516, ['Ethnic', 'Festive', 'Party'], 'runway new viral', WOMEN],
  ['Classic Black Tuxedo', 'Men', 'Tuxedo', 14900, 17500, 'Wool blend with satin lapel', 'Black', 37263586, ['Formal', 'Party', 'Wedding'], 'runway popular', ADULT],
  ['Ivory Slip Dress', 'Women', 'Dress', 4200, 4900, 'Satin', 'Ivory', 27641317, ['Western', 'Party'], 'runway new', WOMEN],
  ['Boys Ivory Kurta Set', 'Kids', 'Boys Kurta', 1990, 2390, 'Cotton', 'Ivory', 18751507, ['Ethnic', 'Festive'], 'popular', KIDS], // grey backdrop → not on the white runway
  ['Mint Floral Kurta', 'Women', 'Kurti', 2490, 2890, 'Printed rayon', 'Mint floral', 35504999, ['Ethnic', 'Casual'], 'runway new', WOMEN],
  ['Cocoa Brown Suit', 'Men', '2 Piece Suit', 11500, 12900, 'Wool blend', 'Brown', 7368063, ['Formal', 'Western'], 'runway new', ADULT],
  ['Jet Black Two Piece Suit', 'Men', '2 Piece Suit', 10900, 0, 'Poly-viscose', 'Black', 36700225, ['Formal', 'Party'], 'popular', ADULT],
  ['Onyx Business Suit', 'Men', '2 Piece Suit', 11900, 13500, 'Italian suiting', 'Black', 16970143, ['Formal'], '', ADULT],
  ['Cobalt Casual Blazer', 'Men', 'Blazer', 5400, 6200, 'Cotton blend', 'Cobalt blue', 3209639, ['Casual', 'Western'], 'new', ADULT],
  ['Charcoal Grey Suit', 'Men', '3 Piece Suit', 13900, 0, 'Wool blend', 'Charcoal', 32844862, ['Formal', 'Wedding'], '', ADULT],
  ['Aqua Skater Dress', 'Women', 'Dress', 2900, 3400, 'Crepe', 'Aqua', 31046830, ['Western', 'Casual'], 'new', WOMEN],
  ['Black Tie-Front Co-ord', 'Women', 'Co-ord Set', 3900, 0, 'Crepe', 'Black', 20828586, ['Western', 'Party'], 'viral', WOMEN],
  ['Chocolate Knit Top & Jeans', 'Women', 'Co-ord Set', 3200, 3600, 'Knit & denim', 'Brown', 22223042, ['Western', 'Casual'], '', WOMEN],
  ['Monochrome Midi Dress', 'Women', 'Dress', 3600, 0, 'Crepe', 'Black & white', 30246248, ['Western', 'Party'], '', WOMEN],
  ['Leopard Silk Blouse Set', 'Women', 'Co-ord Set', 4400, 4900, 'Satin silk', 'Leopard', 32166790, ['Western', 'Party'], 'viral', WOMEN],
  ['Ivory Mini Dress', 'Women', 'Dress', 3400, 0, 'Crepe', 'Ivory', 27641316, ['Western', 'Party'], '', WOMEN],
];

export async function seedStudioCatalog() {
  const claimed = await Setting.findOneAndUpdate({ key: 'site', catalogV3Seeded: { $ne: true } }, { $set: { catalogV3Seeded: true } }, { strict: false });
  if (!claimed) return;
  const existing = new Set((await Product.find({}, 'name')).map((p) => p.name));
  const now = Date.now();
  let added = 0;
  for (const [i, [name, category, subCategory, price, mrp, fabric, color, photo, styles, tags, sizes]] of STUDIO.entries()) {
    if (existing.has(name)) continue;
    // eslint-disable-next-line no-await-in-loop
    await Product.create({
      name, category, subCategory, price, ...(mrp ? { mrp } : {}), fabric, color, styles, sizes,
      description: DESCRIPTION(name, fabric, styles),
      images: img(photo),
      sold: 40 + ((STUDIO.length - i) * 7) % 50,
      ...flags(tags),
      onRunway: tags.includes('runway'),
      createdAt: new Date(now + (STUDIO.length - i) * 6e4), // newest first
    });
    added++;
  }
  console.log(`Catalogue v3 (studio): added ${added} products`);
}

// v4 — runway = full-length studio shots only (consistent framing). Adds three new pieces and
// takes the half-body shots off the runway (they stay in the shop).
const STUDIO_V4 = [
  ['Rust Printed Kurta Dress', 'Women', 'Kurti', 3290, 3890, 'Printed cotton', 'Rust', 35504985, ['Ethnic', 'Casual', 'Festive'], 'runway new popular', WOMEN],
  ['Charcoal Kurta with Stole', 'Men', 'Kurta Set', 3490, 3990, 'Cotton linen with woven stole', 'Charcoal', 8770958, ['Ethnic', 'Festive'], 'new', ADULT], // three-quarter shot → shop only
  ['Floral Tunic with Denim', 'Women', 'Indo-Western Set', 2890, 0, 'Printed rayon tunic', 'Floral', 31879658, ['Indo-Western', 'Casual'], 'runway new viral', WOMEN],
  ['Coral Flare Dress', 'Women', 'Dress', 3190, 3690, 'Crepe', 'Coral', 30381008, ['Western', 'Party'], 'runway new', WOMEN],
];
const OFF_RUNWAY = ['Saffron Kurta with Safa', 'Mint Floral Kurta', 'Cocoa Brown Suit', 'Boys Ivory Kurta Set'];

export async function seedStudioV4() {
  const claimed = await Setting.findOneAndUpdate({ key: 'site', catalogV4Seeded: { $ne: true } }, { $set: { catalogV4Seeded: true } }, { strict: false });
  if (!claimed) return;
  const existing = new Set((await Product.find({}, 'name')).map((p) => p.name));
  const now = Date.now();
  for (const [i, [name, category, subCategory, price, mrp, fabric, color, photo, styles, tags, sizes]] of STUDIO_V4.entries()) {
    if (existing.has(name)) continue;
    // eslint-disable-next-line no-await-in-loop
    await Product.create({
      name, category, subCategory, price, ...(mrp ? { mrp } : {}), fabric, color, styles, sizes,
      description: DESCRIPTION(name, fabric, styles),
      images: img(photo), sold: 55 - i * 5, ...flags(tags), onRunway: tags.includes('runway'),
      createdAt: new Date(now + (10 - i) * 6e4),
    });
  }
  await Product.updateMany({ name: { $in: OFF_RUNWAY } }, { $set: { onRunway: false } });
  console.log('Catalogue v4: runway = full-length studio looks');
}

// v5 — more full-length studio looks (single person, plain white backdrop, head to toe)
const STUDIO_V5 = [
  ['Noir Sequin Saree', 'Women', 'Saree', 7900, 8900, 'Georgette with sequin work', 'Black', 29172779, ['Ethnic', 'Party', 'Festive'], 'runway new viral', FREE],
  ['Red Floral Tunic Set', 'Women', 'Indo-Western Set', 2690, 3190, 'Printed rayon tunic with denim', 'Red floral', 31879662, ['Indo-Western', 'Casual'], 'runway new', WOMEN],
  ['Boys Rose Party Suit', 'Kids', 'Boys Western', 3490, 3990, 'Suiting', 'Rose pink', 16430434, ['Party', 'Formal', 'Wedding'], 'runway new popular', KIDS],
  ['Mauve Draped Gown', 'Women', 'Gown', 12500, 14500, 'Satin crepe', 'Mauve', 9563093, ['Party', 'Wedding'], 'runway new', WOMEN],
  ['Boys Sage Knit Set', 'Kids', 'Boys Western', 1890, 2190, 'Cotton knit', 'Sage', 5560033, ['Casual', 'Western'], 'new', KIDS],
  ['Boys Dino Tee Set', 'Kids', 'Boys Western', 1290, 0, 'Cotton jersey', 'White', 15179149, ['Casual', 'Western'], 'new', KIDS],
];

export async function seedStudioV5() {
  const claimed = await Setting.findOneAndUpdate({ key: 'site', catalogV5Seeded: { $ne: true } }, { $set: { catalogV5Seeded: true } }, { strict: false });
  if (!claimed) return;
  const existing = new Set((await Product.find({}, 'name')).map((p) => p.name));
  const now = Date.now();
  for (const [i, [name, category, subCategory, price, mrp, fabric, color, photo, styles, tags, sizes]] of STUDIO_V5.entries()) {
    if (existing.has(name)) continue;
    // eslint-disable-next-line no-await-in-loop
    await Product.create({
      name, category, subCategory, price, ...(mrp ? { mrp } : {}), fabric, color, styles, sizes,
      description: DESCRIPTION(name, fabric, styles),
      images: img(photo), sold: 50 - i * 4, ...flags(tags), onRunway: tags.includes('runway'),
      createdAt: new Date(now + (20 - i) * 6e4),
    });
  }
  console.log('Catalogue v5: more full-length studio looks');
}

export async function seedCatalog() {
  const claimed = await Setting.findOneAndUpdate({ key: 'site', catalogV2Seeded: { $ne: true } }, { $set: { catalogV2Seeded: true } }, { strict: false });
  if (!claimed) return;

  const existing = new Set((await Product.find({}, 'name')).map((p) => p.name));
  let added = 0;
  const now = Date.now();
  for (const [i, [name, category, subCategory, price, mrp, fabric, color, photo, styles, tags, sizes, video]] of P.entries()) {
    if (existing.has(name)) continue;
    // eslint-disable-next-line no-await-in-loop
    await Product.create({
      name, category, subCategory, price, ...(mrp ? { mrp } : {}), fabric, color, styles, sizes,
      description: DESCRIPTION(name, fabric, styles),
      images: img(photo),
      videos: video ? [pexVideo(video)] : [],
      sold: Math.round(((P.length - i) % 17) * 4 + (tags.includes('popular') ? 60 : 0) + (tags.includes('viral') ? 30 : 0)),
      ...flags(tags),
      // new arrivals get the most recent dates so "Newest" sorting shows them first
      createdAt: new Date(now - (tags.includes('new') ? i : 40 + i) * 36e5),
    });
    added++;
  }

  for (const [name, x] of Object.entries(LEGACY)) {
    const set = { styles: x.styles, ...flags(x.tags) };
    // eslint-disable-next-line no-await-in-loop
    const p = await Product.findOne({ name });
    if (!p) continue;
    Object.assign(p, set);
    if (x.video && !p.videos?.length) p.videos = [pexVideo(x.video)];
    // eslint-disable-next-line no-await-in-loop
    await p.save();
  }
  console.log(`Catalogue v2: added ${added} products`);
}
