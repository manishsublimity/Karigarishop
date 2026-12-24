// Photos for each "what we stitch" option (Pexels, free licence). Keys match the backend GARMENTS_BY lists.
export const pexels = (id, w = 600, h = Math.round(w * 1.25)) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop`;

export const GARMENT_PHOTOS = {
  // Women
  Blouse: 7176430,
  'Suit / Kurti': 30809730,
  Lehenga: 12791932,
  Anarkali: 28512776,
  'Saree fall & pico': 37054322,
  'Gown / Dress': 39227334,
  'Co-ord / Western': 34372390,
  // Men
  Shirt: 11753977,
  Trousers: 32798907,
  'Suit / Blazer': 31981426,
  Sherwani: 37439727,
  'Kurta / Pathani': 17585738,
  'Jodhpuri / Bandhgala': 2060241,
  'Indo-Western': 35313434,
  // Kids
  'Girls lehenga / frock': 12100636,
  'Girls ethnic set': 21050157,
  'Boys kurta set': 34976587,
  'Boys sherwani': 18316340,
  'Kids party wear': 39372988,
  'School uniform': 38727862,
  // any
  Alteration: 6764997,
  Other: 8527897,
};

export const garmentPhoto = (g, w) => (GARMENT_PHOTOS[g] ? pexels(GARMENT_PHOTOS[g], w) : null);

// Short notes for the "What we stitch" tiles
export const GARMENT_NOTES = {
  Blouse: 'Padded, designer & bridal',
  'Suit / Kurti': 'Straight, A-line, palazzo sets',
  Lehenga: 'Bridal, sangeet & festive',
  Anarkali: 'Floor-length & flared',
  'Gown / Dress': 'Party, cocktail, evening',
  'Co-ord / Western': 'Co-ords, dresses, tops',
  Sherwani: 'Groom & wedding guests',
  'Suit / Blazer': '2 & 3 piece, tuxedo',
  'Kurta / Pathani': 'Festive & everyday',
  'Jodhpuri / Bandhgala': 'Royal Rajasthani cut',
  'Indo-Western': 'Jackets, drapes, fusion',
  Shirt: 'Formal & casual, custom fit',
  'Girls lehenga / frock': 'Festive & party',
  'Boys kurta set': 'Kurta-pyjama, bandi sets',
  'Boys sherwani': 'Little groomsmen',
  'Kids party wear': 'Suits, dresses, twin sets',
  'Girls ethnic set': 'Pavadai, sharara, saree',
  'School uniform': 'Made to fit, reorder anytime',
  Alteration: 'Fit fixes, resizing, repairs',
};

// Site imagery (Pexels) used across home / about
export const SITE_PHOTOS = {
  tailorMeasure: 6764997,
  tailorFit: 6765651,
  designerMeasure: 8769360,
  dressFit: 8526970,
  sketch: 8527897,
  sketchStudio: 4622410,
  sewing: 9983579,
  sewingStudio: 3965568,
  delivery: 4464883,
  packing: 9594432,
  fabric: 5504775,
  fabricShop: 9824794,
};

export const pexelsVideo = (path) => `https://videos.pexels.com/video-files/${path}.mp4`;
export const pexelsPoster = (id, w = 600) => `https://images.pexels.com/videos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}`;
