import { ApiError } from './error.js';

const PROD = process.env.NODE_ENV === 'production';

/** Standard protection headers on every response. */
export const securityHeaders = (req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    // scripts aren't limited here: the owner can switch on Google / Meta tags from the admin
    'Content-Security-Policy': "object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
    ...(PROD && { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' }),
  });
  next();
};

/** Uploaded files are only ever media: a script hidden inside an SVG must not run on our address. */
export const uploadHeaders = (res) => res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");

/** Drop keys like {"$gt": ""} from what visitors send, so they can't become database operators. */
const clean = (v, depth = 0) => {
  if (!v || typeof v !== 'object' || depth > 12) return;
  for (const k of Object.keys(v)) {
    if (k.startsWith('$') || k === '__proto__') delete v[k];
    else clean(v[k], depth + 1);
  }
};
export const noOperators = (req, res, next) => { clean(req.query); clean(req.body); next(); };

/**
 * At most `max` requests per visitor in `minutes`. Kept in memory: enough for the single server this
 * runs on (with several servers, move the counts to Redis).
 */
export const limit = ({ max, minutes, message = 'Too many attempts. Please wait a few minutes and try again.' }) => {
  const seen = new Map(); // ip -> { n, until }
  const windowMs = minutes * 60000;
  setInterval(() => { const now = Date.now(); seen.forEach((v, k) => v.until < now && seen.delete(k)); }, windowMs).unref();
  return (req, res, next) => {
    const now = Date.now();
    let hit = seen.get(req.ip);
    if (!hit || hit.until < now) { hit = { n: 0, until: now + windowMs }; seen.set(req.ip, hit); }
    hit.n += 1;
    if (hit.n <= max) return next();
    res.set('Retry-After', String(Math.ceil((hit.until - now) / 1000)));
    return next(new ApiError(429, message));
  };
};

/** Refuse to go live with a missing or guessable login secret. */
export function checkSecrets() {
  const s = process.env.JWT_SECRET || '';
  if (s.length >= 32) return;
  const msg = 'JWT_SECRET is missing or shorter than 32 characters';
  if (PROD) { console.error(`${msg}. Set a long random value and start again.`); process.exit(1); }
  console.warn(`Warning: ${msg}. Fine on your own computer, not when live.`);
}
