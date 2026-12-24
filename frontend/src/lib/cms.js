// Editable website content: what each page's sections contain (schema → admin forms) and the
// built-in default text/images (used until the owner edits something). The storefront merges
// saved content over these defaults, so every page always renders — edited or not.
import { garmentPhoto, GARMENT_NOTES, pexels, pexelsVideo, SITE_PHOTOS } from './garments.js';

/* ------------------------------------------------------------------ field helpers */
const text = (k, label, extra = {}) => ({ k, t: 'text', label, ...extra });
const area = (k, label, extra = {}) => ({ k, t: 'textarea', label, ...extra });
const rich = (k, label, extra = {}) => ({ k, t: 'rich', label, ...extra });
const image = (k, label, extra = {}) => ({ k, t: 'image', label, ...extra });
const link = (k, label, extra = {}) => ({ k, t: 'link', label, ...extra });
const url = (k, label, extra = {}) => ({ k, t: 'url', label, ...extra });
const toggle = (k, label, extra = {}) => ({ k, t: 'toggle', label, ...extra });
const select = (k, label, options, extra = {}) => ({ k, t: 'select', label, options, ...extra });
const list = (k, label, fields, extra = {}) => ({ k, t: 'list', label, fields, ...extra });
const tags = (k, label, extra = {}) => ({ k, t: 'tags', label, ...extra });
const heading = (help) => [text('eyebrow', 'Small heading above', { help: 'The little line in capitals above the title.' }), text('title', 'Title'), text('italic', 'Title — italic part', { help: help || 'Shown in the fancy italic font after the title.' })];
const show = toggle('show', 'Show this section on the page');

/* header menu order: 'home' · 'shop' · 'c:<category>' · 'l:<link id>' · 'trending' */
export const linkKey = (l, i) => 'l:' + (l.id || 'i' + i);
export function orderMenu(keys, order) {
  if (!Array.isArray(order) || !order.length) return keys;
  const first = order.filter((k) => keys.includes(k));
  return [...first, ...keys.filter((k) => !first.includes(k))];
}

/** Pages people can open on the website (for link pickers). */
export const SITE_LINKS = [
  ['/', 'Home'], ['/shop', 'Shop — all products'], ['/shop?tag=new', 'New arrivals'], ['/shop?tag=popular', 'Most popular'], ['/shop?tag=viral', 'Viral / trending'], ['/shop?tag=sale', 'On sale'],
  ['/shop?category=Women', 'Women'], ['/shop?category=Men', 'Men'], ['/shop?category=Kids', 'Kids'], ['/shop?category=Accessories', 'Accessories'],
  ['/book', 'Book a tailor'], ['/consult', 'Consult a designer'], ['/track', 'Track a booking'], ['/testimonials', 'Testimonials'],
  ['/about', 'About us'], ['/contact', 'Contact us'], ['/faq', 'FAQs'],
  ['/shipping-policy', 'Shipping policy'], ['/return-policy', 'Returns & exchanges'], ['/cancellation-policy', 'Cancellation policy'], ['/privacy-policy', 'Privacy policy'], ['/terms', 'Terms & conditions'],
  ['/account', 'My account'], ['/wishlist', 'Wishlist'],
];

/* ------------------------------------------------------------------ policy text (markdown-lite) */
// **bold**, *italic*, [text](/link), "- " bullet lists, "1. " numbered lists, blank line = new paragraph
const POLICY_DEFAULTS = {
  'shipping-policy': {
    title: 'Shipping Policy', intro: 'How and when your Karigari order reaches you.', updated: '4 October 2026',
    sections: [
      { title: 'Shipping charges', body: '**FREE** shipping on orders of ₹2,999 and above. Orders below ₹2,999 have a flat **₹99** delivery fee.\n\nThe shipping charge, if any, is shown in your bag and at checkout before you place the order. There are no hidden charges at delivery.' },
      { title: 'Dispatch & delivery time', body: '- **Ready-to-wear:** dispatched within 2–4 business days; delivered in about 5–8 business days from order.\n- **Custom size / made-to-order:** stitched to your measurements, so they take longer. We confirm the timeline with you by phone after you order.\n- **Bespoke orders** booked through an appointment follow the delivery date agreed with your designer.\n\nDelivery estimates on product pages are indicative. Remote areas, public holidays and courier delays can add a few days.' },
      { title: 'Where we ship', body: 'We currently ship across India. For international orders, please [contact us](/contact) before ordering and we will do our best to help.' },
      { title: 'Cash on delivery', body: 'Cash on delivery is available on all orders. Please keep the exact amount (or a UPI app, where the courier supports it) ready at delivery. Orders may be cancelled if the shipment is refused at the door repeatedly.' },
      { title: 'Tracking your order', body: 'Sign in and open [My account](/account) to see every order and its status — *Pending → Processing → Shipped → Delivered*. We will also reach you on the phone number given at checkout with updates.' },
      { title: 'Damaged or wrong item', body: 'If a parcel arrives damaged or you receive the wrong item, please contact us within 48 hours of delivery with your order number and photos. We will arrange a replacement or refund as described in our [Returns & Exchanges policy](/return-policy).' },
    ],
  },
  'return-policy': {
    title: 'Returns & Exchanges', intro: 'Easy returns and size exchanges within 7 days on ready-to-wear.', updated: '4 October 2026',
    sections: [
      { title: 'Our promise', body: "We want you to love what you wear. If a ready-to-wear piece doesn't work out, you can request a return or exchange within **7 days of delivery**, subject to the conditions below." },
      { title: 'Eligible items', body: '- Ready-to-wear products in standard sizes (XS–3XL, Free Size).\n- Unused, unwashed and unaltered, with all original tags and packaging.\n- Accessories and jewellery in their original, unopened condition.' },
      { title: 'Non-returnable items', body: "- Products ordered in **“Custom”** size or stitched to your measurements.\n- Bespoke and made-to-order pieces, and items altered at your request.\n- Items that are worn, washed, damaged after delivery or missing tags.\n\nBecause these are made specifically for you, we can't resell them. If there is a fitting issue with a custom piece, contact us — we'll do our best to alter it." },
      { title: 'How to request a return or exchange', body: "1. Open the order in [My account](/account) and tap **Return / exchange** within 7 days of delivery — or use the [contact form](/contact) and choose “Returns & exchanges”.\n2. Tell us the reason. Photos help for quality issues.\n3. We'll confirm eligibility and share pickup or drop-off instructions.\n4. Once the item reaches us and passes a quality check, we'll process your exchange or refund." },
      { title: 'Exchanges', body: "Exchanges are offered for a different size of the same product, subject to stock. If the size you need isn't available, we'll offer a refund instead." },
      { title: 'Refunds', body: 'As orders are paid by cash on delivery, refunds are made by bank transfer or UPI to the account you share with us. Refunds are processed within **7 business days** after the returned item passes our quality check.\n\nShipping charges paid on the original order are non-refundable, except when the item was damaged, defective or incorrect.' },
      { title: 'Damaged, defective or wrong items', body: "If you receive a damaged, defective or incorrect product, tell us within 48 hours of delivery. We'll arrange a free pickup and send a replacement or issue a full refund, including shipping." },
    ],
  },
  'cancellation-policy': {
    title: 'Cancellation Policy', intro: "Changed your mind? Here's how cancellations work.", updated: '4 October 2026',
    sections: [
      { title: 'Cancelling before your order is processed', body: "You can cancel an order yourself, free of charge, while its status is **Pending**:\n\n1. Sign in and go to [My account](/account).\n2. Open the order and tap **Cancel order**.\n\nThe order is cancelled immediately and you'll see the status change to *Cancelled*. As orders are cash on delivery, no payment is taken, so there is nothing to refund." },
      { title: 'After the order is processed or shipped', body: "Once an order moves to *Processing* or *Shipped*, the cancel button is no longer available. Contact us as soon as possible — if the parcel hasn't left, we'll try to stop it. If it has already shipped, you can refuse the delivery or follow our [returns process](/return-policy) for eligible items." },
      { title: 'Custom size, made-to-order & bespoke', body: 'Custom-size and made-to-order pieces can be cancelled free of charge until fabric cutting begins. After cutting has started, the order cannot be cancelled because the garment is being made to your measurements. Bespoke appointments can be rescheduled or cancelled anytime before your consultation.' },
      { title: 'Cancellations by Karigari', body: "Rarely, we may need to cancel an order — for example if an item goes out of stock, there's a pricing error, or we can't reach you to confirm delivery details. We'll always inform you, and you won't be charged." },
    ],
  },
  'privacy-policy': {
    title: 'Privacy Policy', intro: "Your trust matters. Here's how we handle your information.", updated: '4 October 2026',
    sections: [
      { title: 'Overview', body: 'This policy explains what personal information Karigari Shop (“we”, “us”) collects when you use our website, how we use it, and the choices you have. By using the site you agree to this policy.' },
      { title: 'Information we collect', body: "- **Account details:** your name, email address, mobile number (optional) and a password, which we store only in encrypted (hashed) form.\n- **Order details:** delivery name, address, city, state, pincode, phone number and the products you order.\n- **Booking & contact requests:** the details you submit in the booking, consultation or contact forms.\n- **Newsletter:** your email address, if you subscribe.\n- **On your device:** your bag, wishlist, last-used delivery address and sign-in token are saved in your browser's local storage so the site remembers them. You can clear them anytime from your browser settings." },
      { title: 'How we use your information', body: '- To create and manage your account and process, deliver and support your orders.\n- To contact you about your order, booking or enquiry.\n- To send our newsletter, only if you have subscribed.\n- To keep the website secure and prevent fraud.' },
      { title: 'Sharing your information', body: 'We do not sell or rent your personal information. We share it only where needed to run the store:\n\n- Courier partners receive your name, address and phone number to deliver your order.\n- Service providers that host our website, database and product images process data on our behalf.\n- Authorities, when required by law.' },
      { title: 'Data security', body: 'Passwords are hashed and never stored in plain text, and account access uses secure sign-in tokens. While no method of transmission over the internet is 100% secure, we take reasonable measures to protect your information.' },
      { title: 'Your choices & rights', body: '- You can view your orders anytime in [My account](/account).\n- To correct or delete your account information, or unsubscribe from the newsletter, [contact us](/contact).\n- We keep order records as long as needed for accounting, tax and legal purposes.' },
      { title: 'Changes to this policy', body: 'We may update this policy from time to time. The “Last updated” date at the top shows when it was last changed.' },
    ],
  },
  terms: {
    title: 'Terms & Conditions', intro: 'The rules for using our website and buying from us.', updated: '4 October 2026',
    sections: [
      { title: 'About these terms', body: 'These terms apply to your use of the Karigari Shop website and any purchase you make on it. By using the site or placing an order, you agree to them. Please also read our [Privacy Policy](/privacy-policy), [Shipping Policy](/shipping-policy), [Returns & Exchanges](/return-policy) and [Cancellation Policy](/cancellation-policy), which form part of these terms.' },
      { title: 'Your account', body: "You're responsible for keeping your password confidential and for activity on your account. Please give accurate information when you register and check out." },
      { title: 'Products, colours & sizing', body: 'Our pieces are handcrafted, so small variations in embroidery, weave and finish are natural and not defects. We try to show colours accurately, but they can look slightly different on different screens. Please check our size guide; for a perfect fit choose “Custom” where available or book a fitting.' },
      { title: 'Prices & payment', body: "All prices are in Indian Rupees (₹) and inclusive of applicable taxes. Shipping charges, if any, are shown before you place your order. Payment is currently by cash on delivery. We reserve the right to correct pricing errors; if an error affects your order, we'll contact you before shipping." },
      { title: 'Orders', body: "Placing an order is an offer to buy. An order is accepted when we dispatch it. We may decline or cancel an order — for example if an item is out of stock or details can't be verified — and will inform you if we do." },
      { title: 'Intellectual property', body: 'All content on this website — designs, photographs, text, logos and graphics — belongs to Karigari Shop or its licensors and may not be copied or used without written permission.' },
      { title: 'Limitation of liability', body: "To the extent permitted by law, our liability for any order is limited to the amount you paid for it. We're not liable for indirect losses or for delays caused by events outside our control." },
      { title: 'Governing law', body: 'These terms are governed by the laws of India. Any disputes are subject to the jurisdiction of the courts of Jaipur, Rajasthan.' },
      { title: 'Contact', body: 'Questions about these terms? [Contact us](/contact).' },
    ],
  },
};

const policySchema = [
  { id: 'top', label: 'Page heading', fields: [text('title', 'Page title'), area('intro', 'Intro line', { rows: 2 }), text('updated', 'Last updated (date)', { help: 'Shown under the title. Change it whenever you edit the policy.' })] },
  { id: 'sections', label: 'Sections', help: 'Each section gets its own heading and appears in “On this page”.', fields: [list('sections', 'Sections', [text('title', 'Section heading'), rich('body', 'Text')], { item: 'title', add: 'Add a section' })] },
];

/* ------------------------------------------------------------------ home page */
const STITCH_DEFAULT = {
  Women: ['Lehenga', 'Blouse', 'Suit / Kurti', 'Gown / Dress', 'Anarkali', 'Co-ord / Western'],
  Men: ['Sherwani', 'Suit / Blazer', 'Kurta / Pathani', 'Jodhpuri / Bandhgala', 'Shirt', 'Indo-Western'],
  Kids: ['Girls lehenga / frock', 'Boys sherwani', 'Boys kurta set', 'Kids party wear', 'Girls ethnic set', 'School uniform'],
};

const HOME = {
  hero: {
    show: true, eyebrow: 'Ready to wear · Tailoring in {city}', title: 'Try the', italic: 'Look.', sub: 'Six looks, styled head to toe. Tap a pin to see the piece.',
    btn1: { label: 'Shop new arrivals', url: '/shop?tag=new' }, btn2: { label: 'Book a tailor', url: '/book' },
  },
  strip: {
    show: true, title: 'Made to measure', text: 'Any piece, stitched to your size — at your doorstep in {city}',
    btn1: { title: 'Book a Tailor', sub: 'Home measurement & pickup', url: '/book' },
    btn2: { title: 'Consult a Designer', sub: 'Call · WhatsApp · Video', url: '/consult' },
  },
  categories: {
    show: true, eyebrow: 'Shop by category', title: 'Find your', italic: 'wardrobe.', link: { label: 'All categories', url: '/shop' },
    mode: 'auto', items: [], picked: [],
  },
  drop: {
    show: true, eyebrow: 'Ready to wear', title: 'The', italic: 'drop.',
    tabs: [
      { label: 'New arrivals', source: 'new', category: '', products: [] },
      { label: 'Most popular', source: 'popular', category: '', products: [] },
      { label: 'Viral now', source: 'viral', category: '', products: [] },
      { label: 'On sale', source: 'sale', category: '', products: [] },
    ],
  },
  reels: { show: true, eyebrow: 'Viral on reels', title: 'Seen on', italic: 'the feed.', sub: 'Styling reels, customer moments and creators wearing Karigari — tap a reel, shop the piece.', tag: '', showTags: true, limit: 24 },
  services: {
    show: true, eyebrow: 'Made to measure · {city}', title: 'Any piece.', italic: 'Your fit.', sub: 'Love something but want it your way? We make it to your measurements — or design something new with you.',
    doors: [
      { title: 'Book a Tailor', line: 'Measured at home. Stitched in our studio. Delivered to your door.', chips: ['Home measurement', 'Fabric pickup', 'Live tracking'], image: pexels(SITE_PHOTOS.tailorMeasure, 1100, 900), cta: 'Book a home visit', url: '/book' },
      { title: 'Consult a Designer', line: 'Not sure what to make? Sketch it with a designer — call, WhatsApp or video.', chips: ['Bridal & occasion', 'Fabric advice', 'Call · WhatsApp · Video'], image: pexels(SITE_PHOTOS.sketch, 1100, 900), cta: 'Talk to a designer', url: '/consult' },
    ],
  },
  stitch: {
    show: true, eyebrow: 'What we stitch', title: 'Tell us what.', italic: "We'll make it.",
    groups: Object.entries(STITCH_DEFAULT).map(([name, items]) => ({ name, items: items.map((g) => ({ name: g, note: GARMENT_NOTES[g] || '', image: garmentPhoto(g, 640), url: `/book?for=${name}&garment=${encodeURIComponent(g)}` })) })),
    alt: { title: 'Alterations & repairs', text: 'Fit fixes, resizing and repairs — picked up from your home and delivered back.', cta: 'Book a pickup', url: '/book?garment=Alteration' },
  },
  how: {
    show: true, eyebrow: 'How doorstep tailoring works', title: '4 steps.', italic: 'You never leave home.', link: { label: 'Track a booking', url: '/track' },
    steps: [
      { title: 'Book in a minute', text: 'Pick what to stitch, a date and a time slot.', where: 'On your phone', image: pexels(SITE_PHOTOS.sketchStudio, 700, 860) },
      { title: 'Tailor visits you', text: 'Measurements taken & fabric picked up at your door.', where: 'At your home', image: pexels(SITE_PHOTOS.tailorFit, 700, 860) },
      { title: 'Stitched by karigars', text: 'Cut & stitched in our studio — track every stage live.', where: 'In our studio', image: pexels(SITE_PHOTOS.sewingStudio, 700, 860) },
      { title: 'Delivered home', text: 'Trial, quality check, packed and dropped back to you.', where: 'At your home', image: pexels(SITE_PHOTOS.delivery, 700, 860) },
    ],
    ctaText: '**Home visits across {city}** · No payment at booking — you get a quote after the visit', cta: { label: 'Book a tailor', url: '/book' },
  },
  craft: {
    show: true, eyebrow: 'The Karigari craft', title: 'Every stitch,', italic: 'by a karigar.',
    text: 'Our tailors and designers cut, stitch and finish every piece in our own studio. Ready-to-wear or made for you — it leaves only when it fits.',
    btn: { label: 'Our story', url: '/about' },
    video: pexelsVideo('6459967/6459967-sd_540_960_30fps'), poster: pexels(SITE_PHOTOS.sewingStudio, 1200, 1000),
    points: [
      { title: 'Hand-finished', text: 'Seams, hems and embroidery finished by hand.' },
      { title: 'Made to measure', text: 'Any piece in your exact size, or a custom design.' },
      { title: 'Doorstep service', text: 'Measured, picked up and delivered at home.' },
    ],
    marquee: ['Zardozi', 'Gota patti', 'Chikankari', 'Aari work', 'Hand-rolled hems', 'Bespoke fits', 'Jaipur karigars'],
  },
  testimonials: { show: true, eyebrow: 'Customer stories', title: 'Loved across', italic: 'Jaipur.', videoLabel: 'Video reviews · in their Karigari outfits' },
};

const linkFields = [text('label', 'Button text'), url('url', 'Opens')];

/* ------------------------------------------------------------------ the registry */
export const PAGES = {
  home: {
    label: 'Home page', path: '/', icon: 'home', group: 'Main pages',
    blurb: 'Banner, made-to-measure strip, categories, product tabs, reels, services, what we stitch, 4 steps, craft and testimonials.',
    defaults: HOME,
    sections: [
      { id: 'hero', label: 'Banner — “Try the Look”', help: 'The first thing people see: the text on the left and the looks on the runway. Opening a look shows its pinned products with price and a link.', fields: [show, ...heading('Shown in italic after the title, e.g. “Look.”'), area('sub', 'Text under the title', { rows: 2 }), { ...link('btn1', 'Button 1 (dark)'), fields: linkFields }, { ...link('btn2', 'Button 2 (outline)'), fields: linkFields }, { k: 'looks', t: 'looks', label: 'Looks' }] },
      { id: 'strip', label: 'Made-to-measure strip', help: 'The black band under the banner. Write {city} to show your city.', fields: [show, text('title', 'Title'), text('text', 'Text'),
        { k: 'btn1', t: 'group', label: 'White button', fields: [text('title', 'Button title'), text('sub', 'Small line'), url('url', 'Opens')] },
        { k: 'btn2', t: 'group', label: 'Outline button', fields: [text('title', 'Button title'), text('sub', 'Small line'), url('url', 'Opens')] }] },
      { id: 'categories', label: 'Shop by category', help: '“Automatic” shows your main categories (and collections) with a product photo. “Pick myself” lets you choose up to 7 of your categories, types or collections — pictures and links fill in by themselves.', fields: [show, ...heading(), { ...link('link', 'Link on the right'), fields: linkFields },
        select('mode', 'Tiles', [['auto', 'Automatic — from my categories'], ['manual', 'Pick myself']]),
        { k: 'picked', t: 'categoryTiles', label: 'Tiles' }] },
      { id: 'drop', label: 'Ready to wear — product tabs', help: 'Each tab shows up to 12 products. Pick where they come from: a label (New / Popular / Viral / Sale), a category, or products you choose one by one.', fields: [show, ...heading(),
        list('tabs', 'Tabs', [text('label', 'Tab name'), select('source', 'Show', [['new', 'New arrivals (products marked “New”)'], ['popular', 'Most popular'], ['viral', 'Viral / trending'], ['sale', 'On sale (MRP higher than price)'], ['latest', 'Latest added'], ['category', 'A category'], ['picked', 'Products I pick']]), { k: 'category', t: 'category', label: 'Category (if “A category”)' }, { k: 'products', t: 'products', label: 'Products (if “Products I pick”)' }], { item: 'label', max: 6, add: 'Add a tab' })] },
      { id: 'reels', label: 'Reels', help: 'Add, remove and reorder the videos in Website → Reels. Give reels tags (a celebrity’s name, “Wedding”…) to show filter chips here, or show only one tag.', fields: [show, ...heading(), area('sub', 'Text', { rows: 2 }), { k: '_preview', t: 'reelsPreview', label: 'Preview' }, { k: 'tag', t: 'reelTag', label: 'Show only reels tagged', help: 'Tags are added on each reel in Reels.' }, toggle('showTags', 'Show tag filter chips above the reels'), { k: 'limit', t: 'number', label: 'How many reels', min: 3, max: 48 }] },
      { id: 'services', label: 'Any piece. Your fit. (two doors)', help: 'Write {city} to show your city.', fields: [show, ...heading(), area('sub', 'Text', { rows: 2 }),
        list('doors', 'Doors', [text('title', 'Title'), area('line', 'Line', { rows: 2 }), tags('chips', 'Small tags'), image('image', 'Photo (shown on hover)'), text('cta', 'Button text'), url('url', 'Opens')], { item: 'title', max: 2, min: 2 })] },
      { id: 'stitch', label: 'What we stitch', help: 'Tabs (Women / Men / Kids…) with garment tiles. Each tile opens the booking form with that garment chosen.', fields: [show, ...heading(),
        list('groups', 'Tabs', [text('name', 'Tab name'), list('items', 'Garments', [text('name', 'Garment'), text('note', 'Small line'), image('image', 'Photo'), url('url', 'Opens')], { item: 'name', max: 8, add: 'Add a garment' })], { item: 'name', max: 5, add: 'Add a tab' }),
        { k: 'alt', t: 'group', label: 'Alterations box', fields: [text('title', 'Title'), area('text', 'Text', { rows: 2 }), text('cta', 'Button text'), url('url', 'Opens')] }] },
      { id: 'how', label: 'How it works — 4 steps', help: 'In the bottom line, **text** is bold and {city} shows your city.', fields: [show, ...heading(), { ...link('link', 'Link on the right'), fields: linkFields },
        list('steps', 'Steps', [text('title', 'Title'), area('text', 'Text', { rows: 2 }), text('where', 'Where (small tag)'), image('image', 'Photo')], { item: 'title', max: 6, add: 'Add a step' }),
        text('ctaText', 'Bottom line'), { ...link('cta', 'Bottom button'), fields: linkFields }] },
      { id: 'craft', label: 'The craft (video band)', fields: [show, ...heading(), area('text', 'Text', { rows: 3 }), { ...link('btn', 'Button'), fields: linkFields },
        { k: 'video', t: 'video', label: 'Background video', help: 'MP4, plays muted on a loop.' }, image('poster', 'Picture shown before the video loads'),
        list('points', 'Three promises', [text('title', 'Title'), text('text', 'Text')], { item: 'title', max: 4 }), tags('marquee', 'Moving words at the bottom')] },
      { id: 'testimonials', label: 'Testimonials', help: 'Add written reviews and customer videos in Website → Testimonials.', fields: [show, { k: '_preview', t: 'testimonialsPreview', label: 'Preview' }, ...heading(), text('videoLabel', 'Label above the videos')] },
    ],
  },
  about: {
    label: 'About us', path: '/about', icon: 'info', group: 'Main pages', blurb: 'Your story, two ways to shop, how a piece is made, values and the closing quote.',
    defaults: {
      hero: { eyebrow: 'Our story', title: 'Made by hand.', italic: 'Worn with heart.', text: 'Karigari began with a simple idea: clothing should look great, fit perfectly, be made from fine fabric, and be good value for money. Since 2016 our designers and tailors have been creating outfits for women, men and kids — from everyday kurtas to complete wedding wardrobes.', btn1: { label: 'Shop the collection', url: '/shop' }, btn2: { label: 'Book a tailor', url: '/book' }, images: [pexels(SITE_PHOTOS.sewingStudio, 700, 900), pexels(37439727, 520, 680), pexels(12791932, 520, 680)], badgeTop: '2016', badgeBottom: 'stitching since' },
      ways: { eyebrow: 'Two ways to wear Karigari', title: 'Ready when you are.', italic: 'Or made for you.', cards: [
        { small: '01 · Ready to wear', title: 'Shop the collection', text: 'Men, women & kids — ethnic, Indo-Western & Western. New pieces every week.', image: pexels(35542193, 900, 700), url: '/shop' },
        { small: '02 · Made to measure', title: 'A tailor at your door', text: 'Measured at home in {city}, stitched in our studio, delivered back to you.', image: pexels(SITE_PHOTOS.tailorFit, 900, 700), url: '/book' },
      ] },
      journey: { eyebrow: 'How a piece is made', title: 'From sketch', italic: 'to your door.', steps: [
        { title: 'Sketch', text: 'Every piece starts on paper — your idea or ours.', image: pexels(SITE_PHOTOS.sketch, 500, 640) },
        { title: 'Fabric', text: 'Silks, brocades, linens and suitings, chosen by hand.', image: pexels(SITE_PHOTOS.fabric, 500, 640) },
        { title: 'Measure', text: 'At your home, or from a garment that already fits.', image: pexels(SITE_PHOTOS.tailorMeasure, 500, 640) },
        { title: 'Stitch', text: 'Cut, stitched and finished by our karigars.', image: pexels(SITE_PHOTOS.sewing, 500, 640) },
        { title: 'Deliver', text: 'Trial, quality check, packed and brought to your door.', image: pexels(SITE_PHOTOS.packing, 500, 640) },
      ] },
      craft: { show: true },
      values: { eyebrow: 'What we stand for', title: 'Our', italic: 'craft.', items: [
        { title: 'Classic tailoring', text: 'Time-tested principles of cut and construction in every garment.' },
        { title: 'Handwork', text: 'Embroidery and finishing done by hand by skilled karigars.' },
        { title: 'Fit first', text: 'Ready-to-wear sizes, or made to your exact measurements.' },
        { title: 'Honest value', text: 'Fine fabrics and craftsmanship, priced fairly.' },
      ] },
      quote: { text: '“Our success is built on understanding the principles of classic tailoring — and combining them with modern design and technology.”', by: '— The Karigari studio', btn1: { label: 'Consult a designer', url: '/consult' }, btn2: { label: "See what's new", url: '/shop?tag=new' } },
    },
    sections: [
      { id: 'hero', label: 'Top of the page', fields: [...heading(), area('text', 'Story', { rows: 5 }), { ...link('btn1', 'Button 1'), fields: linkFields }, { ...link('btn2', 'Button 2'), fields: linkFields }, { k: 'images', t: 'images', label: 'Three photos', max: 3 }, text('badgeTop', 'Badge — big text'), text('badgeBottom', 'Badge — small text')] },
      { id: 'ways', label: 'Two ways to shop', fields: [...heading(), list('cards', 'Cards', [text('small', 'Small line'), text('title', 'Title'), area('text', 'Text', { rows: 2 }), image('image', 'Photo'), url('url', 'Opens')], { item: 'title', max: 2, min: 2 })] },
      { id: 'journey', label: 'How a piece is made', fields: [...heading(), list('steps', 'Steps', [text('title', 'Title'), text('text', 'Text'), image('image', 'Photo')], { item: 'title', max: 6, add: 'Add a step' })] },
      { id: 'craft', label: 'Craft video band', help: 'The same band as on the home page — edit its text in Home page → The craft.', fields: [show] },
      { id: 'values', label: 'Values', fields: [...heading(), list('items', 'Values', [text('title', 'Title'), area('text', 'Text', { rows: 2 })], { item: 'title', max: 6, add: 'Add a value' })] },
      { id: 'quote', label: 'Closing quote', fields: [area('text', 'Quote', { rows: 3 }), text('by', 'By'), { ...link('btn1', 'Button 1'), fields: linkFields }, { ...link('btn2', 'Button 2'), fields: linkFields }] },
    ],
  },
  contact: {
    label: 'Contact us', path: '/contact', icon: 'mail', group: 'Main pages', blurb: 'Heading, contact cards (phone, email, WhatsApp, address, booking), opening hours and the message form.',
    defaults: {
      top: { eyebrow: "We're here to help", title: 'Contact us', intro: 'Questions about an order, sizing or a custom outfit? Send us a message or reach us directly.', hours: '', formTitle: 'Send us a message', formNote: 'We usually reply within a few hours.' },
      cards: [
        { icon: 'phone', title: 'Call us', text: '{phone}', url: 'tel:{phone}' },
        { icon: 'whatsapp', title: 'WhatsApp', text: 'Chat with us', url: 'whatsapp' },
        { icon: 'mail', title: 'Email', text: '{email}', url: 'mailto:{email}' },
        { icon: 'calendar', title: 'Book a tailor', text: 'Home visit for measurements', url: '/book' },
      ],
      map: { address: '', embed: '' },
    },
    sections: [
      { id: 'top', label: 'Page heading', fields: [text('eyebrow', 'Small heading'), text('title', 'Title'), area('intro', 'Intro', { rows: 2 }), text('hours', 'Opening hours', { help: 'e.g. Mon–Sat, 11am–8pm. Leave empty to hide.' }), text('formTitle', 'Form heading'), text('formNote', 'Line under the form heading')] },
      { id: 'cards', label: 'Contact cards', help: 'Write {phone}, {email} or {city} to use your details from Settings. Link “whatsapp” opens a WhatsApp chat.', fields: [list('cards', 'Cards', [select('icon', 'Icon', [['phone', 'Phone'], ['whatsapp', 'WhatsApp'], ['mail', 'Email'], ['calendar', 'Booking'], ['pin', 'Address'], ['clock', 'Hours'], ['instagram', 'Instagram']]), text('title', 'Title'), text('text', 'Text'), text('url', 'Link', { help: 'tel:…, mailto:…, whatsapp, /book or https://…' })], { item: 'title', max: 6, add: 'Add a card' })] },
      { id: 'map', label: 'Studio address & map', fields: [area('address', 'Address', { rows: 2, help: 'Leave empty to hide.' }), text('embed', 'Google Maps link', { help: 'Google Maps → Share → copy link.' })] },
    ],
  },
  faq: {
    label: 'FAQs', path: '/faq', icon: 'help', group: 'Help & policies', blurb: 'Questions and answers, in groups. Also helps Google & AI assistants answer about you.',
    defaults: {
      top: { eyebrow: 'Help centre', title: 'Frequently asked questions', intro: 'Quick answers about orders, delivery, returns, sizing and doorstep tailoring.' },
      groups: [
        { title: 'Orders & payment', items: [
          { q: 'How do I place an order?', a: 'Choose a product, select your size and add it to your bag. Open the bag, tap **Checkout**, sign in or create an account, enter your delivery address and place the order.' },
          { q: 'Which payment methods do you accept?', a: 'We currently accept cash on delivery. Online payments are coming soon.' },
          { q: 'How can I track my order?', a: 'Sign in and open [My account](/account). Each order shows its status: Pending, Processing, Shipped or Delivered.' },
          { q: 'Can I change my order after placing it?', a: "While the order is *Pending*, cancel it from your account and place a new one, or [contact us](/contact) and we'll help." },
        ] },
        { title: 'Shipping', items: [
          { q: 'How much is shipping?', a: 'Shipping is free on orders of ₹2,999 and above. Below that, a flat ₹99 applies.' },
          { q: 'How long will delivery take?', a: "Ready-to-wear is usually delivered in 5–8 business days. Custom-size and made-to-order pieces take longer — we'll confirm the timeline with you. See our [Shipping Policy](/shipping-policy)." },
          { q: 'Do you ship outside India?', a: 'We currently ship within India. For international orders, please [get in touch](/contact).' },
        ] },
        { title: 'Returns, exchanges & cancellations', items: [
          { q: 'What is your return policy?', a: "Eligible ready-to-wear items can be returned or exchanged within 7 days of delivery if unused with tags. Custom and made-to-order pieces aren't returnable. [Read the full policy](/return-policy)." },
          { q: 'How do I return or exchange an item?', a: 'Open the delivered order in [My account](/account) and tap **Return / exchange**. We arrange the pickup.' },
          { q: 'How do I cancel an order?', a: "Open the order in [My account](/account) and tap **Cancel order** while it's Pending. [More about cancellations](/cancellation-policy)." },
          { q: 'When will I get my refund?', a: 'Refunds are sent by bank transfer or UPI within 7 business days after the returned item passes our quality check.' },
        ] },
        { title: 'Doorstep tailoring', items: [
          { q: 'How does doorstep tailoring work?', a: '[Book a tailor](/book), pick what to stitch, a date and a time slot. A tailor visits your home, takes measurements and picks up your fabric. We stitch it in our studio and deliver it back — you can [track every stage](/track).' },
          { q: 'Which areas do you visit?', a: 'We visit selected areas of Jaipur. Enter your pincode on the booking page to check.' },
          { q: 'Do I pay when I book?', a: 'No. You get a quote after the home visit, once we know the garment, fabric and work.' },
          { q: 'Can I get alterations?', a: 'Yes — fit fixes, resizing and repairs are picked up from your home. [Book a pickup](/book?garment=Alteration).' },
        ] },
        { title: 'Sizing', items: [
          { q: 'How do I find my size?', a: 'Every product page has a **Size guide** link with chest, waist and hip measurements. Between sizes? Choose the larger size, or pick “Custom” where available.' },
          { q: 'What does “Custom” size mean?', a: 'The piece is stitched to your measurements. After you order, our team calls you to take or confirm your measurements.' },
        ] },
      ],
    },
    sections: [
      { id: 'top', label: 'Page heading', fields: [text('eyebrow', 'Small heading'), text('title', 'Title'), area('intro', 'Intro', { rows: 2 })] },
      { id: 'groups', label: 'Questions', help: 'Answers support **bold**, *italic* and [links](/contact).', fields: [list('groups', 'Groups', [text('title', 'Group name'), list('items', 'Questions', [text('q', 'Question'), rich('a', 'Answer', { rows: 3 })], { item: 'q', add: 'Add a question' })], { item: 'title', add: 'Add a group' })] },
    ],
  },
  ...Object.fromEntries(Object.entries(POLICY_DEFAULTS).map(([key, d]) => [key, {
    label: d.title, path: `/${key}`, icon: 'file', group: 'Help & policies', blurb: d.intro, defaults: d, sections: policySchema,
  }])),
  shop: { label: 'Shop', path: '/shop', icon: 'grid', group: 'Shop & service pages', blurb: 'The product listing. Content comes from your products & categories — set its search listing here.', defaults: {}, sections: [], seoOnly: true },
  book: { label: 'Book a tailor', path: '/book', icon: 'scissors', group: 'Shop & service pages', blurb: 'The booking form. Garments, slots and areas come from Service areas & slots.', defaults: {}, sections: [], seoOnly: true },
  consult: { label: 'Consult a designer', path: '/consult', icon: 'sparkle', group: 'Shop & service pages', blurb: 'Designer consultation form.', defaults: {}, sections: [], seoOnly: true },
  track: { label: 'Track a booking', path: '/track', icon: 'truck', group: 'Shop & service pages', blurb: 'Customers check their tailoring job status.', defaults: {}, sections: [], seoOnly: true },
  testimonials: { label: 'Testimonials page', path: '/testimonials', icon: 'quote', group: 'Shop & service pages', blurb: 'All customer stories. The stories are managed in Website → Testimonials.', defaults: {}, sections: [], seoOnly: true },
};

/* ------------------------------------------------------------------ header & footer */
export const LAYOUT = {
  header: {
    label: 'Header & menu', defaults: {
      announcements: ['New arrivals every week — Men, Women & Kids', 'Doorstep tailoring across {city}', 'Free shipping on ready-to-wear above ₹2,999', 'Any piece can be made to your measurements'],
      showCategories: true, showTrending: true, trendingLabel: 'Trending', homeLabel: 'Home', shopLabel: 'Shop',
      links: [],
      cta: { label: 'Tailor at home', url: '/book' },
    },
    sections: [
      { id: 'tree', label: 'Menu', help: 'Left to right, as on the website. Drag to reorder, type to rename, × to remove, and “Add to menu” for pages, categories, products or your own link.', fields: [{ k: '_tree', t: 'menutree', label: 'Menu' }] },
      { id: 'announce', label: 'Announcement bar', help: 'The scrolling black bar at the very top. {city} shows your city.', fields: [{ k: 'announcements', t: 'tags', label: 'Messages', help: 'Press Enter after each message.' }] },
      { id: 'logo', label: 'Header logo', help: 'Leave empty to use the main logo from Settings → Logo, name & contact.', fields: [image('logo', 'Logo for the header'), { k: 'logoHeight', t: 'number', label: 'Height (px)', min: 20, max: 80 }] },
      { id: 'cta', label: 'Button on the right', fields: [{ ...link('cta', 'Button'), fields: linkFields }] },
    ],
  },
  footer: {
    label: 'Footer', defaults: {
      about: 'Doorstep tailoring in Jaipur — we measure at home, pick up your fabric and deliver it stitched. Plus a ready-to-wear collection, made with care.',
      socials: [{ platform: 'instagram', url: 'https://www.instagram.com/' }, { platform: 'youtube', url: 'https://www.youtube.com/' }, { platform: 'facebook', url: 'https://www.facebook.com/' }],
      columns: [
        { title: 'Services', links: [{ label: 'Book a tailor', url: '/book' }, { label: 'Consult a designer', url: '/consult' }, { label: 'Track a booking', url: '/track' }, { label: 'Testimonials', url: '/testimonials' }, { label: 'About us', url: '/about' }] },
        { title: 'Shop', links: [{ label: 'Women', url: '/shop?category=Women' }, { label: 'Men', url: '/shop?category=Men' }, { label: 'Accessories', url: '/shop?category=Accessories' }, { label: 'New arrivals', url: '/shop?tag=new' }, { label: 'Contact us', url: '/contact' }] },
        { title: 'Help', links: [{ label: 'FAQs', url: '/faq' }, { label: 'My orders & bookings', url: '/account' }, { label: 'Shipping policy', url: '/shipping-policy' }, { label: 'Returns & exchanges', url: '/return-policy' }, { label: 'Cancellation policy', url: '/cancellation-policy' }] },
      ],
      contactTitle: 'Get in touch',
      newsletter: { show: true, eyebrow: 'The Karigari Letter', title: 'First look at new edits,', italic: 'before anyone else.', text: 'One thoughtful email when a new collection lands. No spam, unsubscribe anytime.' },
      legal: [{ label: 'Privacy', url: '/privacy-policy' }, { label: 'Terms', url: '/terms' }, { label: 'Shipping', url: '/shipping-policy' }, { label: 'Returns', url: '/return-policy' }],
      bottom: '© {year} {name} · Crafted in India',
      wordmark: true,
    },
    sections: [
      { id: 'brand', label: 'Logo, about & social links', help: 'Add as many social profiles as you like — each gets its own icon. Leave the logo empty to use the main one.', fields: [image('logo', 'Footer logo (e.g. a white version)'), area('about', 'Short about text', { rows: 3 }), { k: 'socials', t: 'socials', label: 'Social links' }] },
      { id: 'columns', label: 'Link columns', help: 'Services, Shop, Help… add, rename or reorder columns and their links. The “Get in touch” column shows your phone and email.', fields: [list('columns', 'Columns', [text('title', 'Column title'), list('links', 'Links', [text('label', 'Text'), url('url', 'Opens')], { item: 'label', add: 'Add a link' })], { item: 'title', max: 5, add: 'Add a column' }), text('contactTitle', '“Get in touch” column title'), { k: 'contact', t: 'contactLines', label: 'Get in touch lines' }] },
      { id: 'newsletter', label: 'Newsletter box', fields: [{ k: 'newsletter', t: 'group', label: 'Newsletter', fields: [toggle('show', 'Show the newsletter box'), ...heading(), area('text', 'Text', { rows: 2 })] }] },
      { id: 'bottom', label: 'Bottom line', fields: [text('bottom', 'Copyright line', { help: '{year} = this year, {name} = your store name.' }), list('legal', 'Small links', [text('label', 'Text'), url('url', 'Opens')], { item: 'label', add: 'Add a link' }), toggle('wordmark', 'Show the big faded name')] },
    ],
  },
};

export const ALL = { ...PAGES, ...LAYOUT };

/* ------------------------------------------------------------------ merging */
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
/** Saved values win; anything missing falls back to the default. Arrays are replaced whole. */
export function merge(def, saved) {
  if (saved === undefined || saved === null) return def;
  if (!isObj(def) || !isObj(saved)) return saved;
  const out = { ...def };
  Object.keys(saved).forEach((k) => { out[k] = merge(def[k], saved[k]); });
  return out;
}

/** Replace {city}, {year}, {name} placeholders. */
export const fill = (s, vars = {}) => (typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m)) : s);
