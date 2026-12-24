// Single source of truth for store details and policy numbers used across the
// policy pages, FAQ, footer and checkout copy. Review these with your business/legal
// advisor — the values marked "REVIEW" are sensible defaults, not decisions we can make for you.
import { FREE_SHIPPING_ABOVE, SHIPPING_FEE } from '../context/CartContext';

export const STORE = {
  name: 'Karigari Shop',
  email: 'karigarishop@gmail.com',
  phone: '+91 93093 92660',
  phoneHref: 'tel:+919309392660',
  hours: '', // REVIEW: e.g. 'Mon–Sat, 11am–8pm' — left empty so nothing inaccurate is shown
  jurisdiction: 'India', // REVIEW: add your city for the courts clause, e.g. 'Bhopal, Madhya Pradesh'
};

export const POLICY = {
  lastUpdated: '4 October 2026',
  freeShippingAbove: FREE_SHIPPING_ABOVE,
  shippingFee: SHIPPING_FEE,
  dispatchDays: '2–4 business days', // REVIEW
  deliveryDays: '5–8 business days', // matches the estimate shown on product pages
  returnDays: 7, // REVIEW: days after delivery to request a return/exchange
  refundDays: '7 business days', // REVIEW: time to refund after the return is received
};

export const POLICY_PAGES = [
  { to: '/shipping-policy', label: 'Shipping Policy' },
  { to: '/return-policy', label: 'Returns & Exchanges' },
  { to: '/cancellation-policy', label: 'Cancellation Policy' },
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms & Conditions' },
  { to: '/faq', label: 'FAQs' },
];
