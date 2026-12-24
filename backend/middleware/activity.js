import ActivityLog from '../models/ActivityLog.js';

// Records every successful change made from the admin / staff panel (POST, PUT, PATCH, DELETE),
// so the owner can see who changed what and when (Admin → Settings → Activity log).
const MODULES = [
  [/^\/api\/products\/[^/]+\/reviews/, null], // customers writing reviews aren't admin activity
  [/^\/api\/products/, 'Products'],
  [/^\/api\/admin\/products/, 'Products'],
  [/^\/api\/admin\/categories/, 'Categories'],
  [/^\/api\/admin\/stock/, 'Inventory'],
  [/^\/api\/admin\/orders\/[^/]+\/return/, 'Returns'],
  [/^\/api\/admin\/orders/, 'Orders'],
  [/^\/api\/admin\/users/, 'Customers'],
  [/^\/api\/admin\/reviews/, 'Reviews'],
  [/^\/api\/admin\/messages/, 'Inbox'],
  [/^\/api\/(admin|staff)\/bookings/, 'Bookings'],
  [/^\/api\/(admin|staff)\/consultations/, 'Consultations'],
  [/^\/api\/admin\/team/, 'Team'],
  [/^\/api\/admin\/roles/, 'Roles'],
  [/^\/api\/admin\/content\/header/, 'Header'],
  [/^\/api\/admin\/content\/footer/, 'Footer'],
  [/^\/api\/admin\/content/, 'Pages'],
  [/^\/api\/admin\/testimonials/, 'Testimonials'],
  [/^\/api\/admin\/reels/, 'Reels'],
  [/^\/api\/admin\/media\/delete/, 'Media'],
  [/^\/api\/admin\/media/, null], // uploads are logged as part of what they're used for
  [/^\/api\/admin\/logs/, null],
  [/^\/api\/admin\/redirects/, 'SEO'],
  [/^\/api\/admin\/settings/, 'settings'],
];

function settingsModule(body = {}) {
  const k = Object.keys(body);
  if (k.every((x) => ['colors', 'fabrics'].includes(x))) return 'Colours & fabrics';
  if (k.includes('seo')) return 'SEO';
  if (k.includes('pincodes') || k.includes('timeSlots') || k.includes('minLeadDays')) return 'Service areas';
  return 'Brand';
}

const pick = (...v) => v.find((x) => typeof x === 'string' && x.trim());

function describe(req, body, out, module) {
  const b = body || {};
  const o = out && typeof out === 'object' ? out : {};
  if (Array.isArray(b.ids)) return `${b.action || 'Bulk change'} · ${b.ids.length} item${b.ids.length === 1 ? '' : 's'}${o.message ? ` — ${o.message}` : ''}`;
  if (module === 'Pages' || module === 'Header' || module === 'Footer') return `${req.path.split('/').pop()} page content`;
  if (module === 'Colours & fabrics') return `${(b.colors || []).length} colours · ${(b.fabrics || []).length} fabrics`;
  const name = pick(b.name, b.title, o.name, o.title, o.code, o.label, b.label, o.user?.name);
  const status = b.status ? ` → ${b.status}` : '';
  const assigned = b.assignedTo || b.crew ? ' · team changed' : '';
  const stock = Array.isArray(b.sizes) ? ` · stock ${b.sizes.map((s) => `${s.size}:${s.stock}`).join(' ')}` : b.adjust ? ` · ${b.size} ${b.adjust > 0 ? '+' : ''}${b.adjust}` : '';
  return `${name || o.message || ''}${status}${assigned}${stock}`.trim() || req.path;
}

export function activity(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const send = res.json.bind(res);
  res.json = (out) => {
    try {
      const url = (req.originalUrl || '').split('?')[0];
      const hit = MODULES.find(([rx]) => rx.test(url));
      let module = hit ? hit[1] : 'Other';
      if (module === 'settings') module = settingsModule(req.body);
      if (module && res.statusCode < 400 && req.user && req.user.role !== 'user') {
        const action = req.method === 'DELETE' ? 'Deleted' : req.method === 'POST' && !/bulk|reorder|return/.test(url) ? 'Created' : 'Updated';
        ActivityLog.create({
          module, action, path: url.slice(0, 200),
          target: String(out?._id || url.split('/').pop() || '').slice(0, 120),
          summary: describe(req, req.body, out, module).slice(0, 300),
          user: { id: req.user._id, name: req.user.name, role: req.user.role },
        }).catch(() => {});
      }
    } catch { /* logging must never break a request */ }
    return send(out);
  };
  return next();
}
