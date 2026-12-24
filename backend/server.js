import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import engagementRoutes from './routes/engagementRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';
import { ensureAdmin } from './scripts/createAdmin.js';
import { seedDemoProducts } from './scripts/seedDemo.js';
import { UPLOAD_DIR } from './config/cloudinary.js';
import serviceRoutes from './routes/serviceRoutes.js';
import staffRoutes from './routes/staffRoutes.js';
import { seedServiceDemo, seedContentV2, seedContentV3 } from './scripts/seedService.js';
import { seedCatalog, seedStudioCatalog, seedStudioV4, seedStudioV5 } from './scripts/seedCatalog.js';
import { sitemap } from './controllers/seoController.js';
import Setting from './models/Setting.js';
import Category from './models/Category.js';
import { robots, llms } from './controllers/contentController.js';
import { pageHandler } from './utils/seoRender.js';
import { securityHeaders, uploadHeaders, noOperators, checkSecrets } from './middleware/security.js';
import { activity } from './middleware/activity.js';
import { fixColourSwatches, seedRunwayLooks, seedDemoTailoring } from './scripts/seedV6.js';
import { importSnapshot } from './scripts/snapshot.js';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const PROD = process.env.NODE_ENV === 'production';
// the built website (frontend/dist) — served by this same server when live, so one URL runs everything
const WEB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../frontend/dist');

checkSecrets();
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // behind the host's proxy: use the visitor's real address and https
app.use(securityHeaders);
app.use(compression());

// live: the website and the API share one address, so any origin listed in CLIENT_URL (comma separated) is extra
app.use(cors({ origin: PROD ? (process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim()) : false) : (process.env.CLIENT_URL || 'http://localhost:5173'), credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(noOperators);
app.use('/api', (req, res, next) => { res.set('X-Robots-Tag', 'noindex'); next(); }); // raw data isn't a page (crawlers may still read it while rendering)
// Uploaded videos can be big; serve them with range requests (express.static does) for smooth seeking.
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

app.get('/api/health', (req, res) => res.json({ ok: true }));
// SEO: live sitemap of every page, category and product (point robots.txt at it)
app.get(['/sitemap.xml', '/api/sitemap.xml'], sitemap);
app.get(['/robots.txt', '/api/robots.txt'], robots);
app.get(['/llms.txt', '/api/llms.txt'], llms);
// Product images saved locally when Cloudinary isn't configured
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '30d', fallthrough: false, setHeaders: uploadHeaders }));

app.use(['/api/admin', '/api/products', '/api/staff'], activity); // admin activity log
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api', serviceRoutes);
app.use('/api', engagementRoutes);

// live: serve the website itself. Every page address gets HTML with its own title, text and data (utils/seoRender.js)
if (PROD && fs.existsSync(path.join(WEB_DIR, 'index.html'))) {
  // built files carry a hash in their name, so browsers can keep them for good
  app.use('/assets', express.static(path.join(WEB_DIR, 'assets'), { maxAge: '1y', immutable: true, fallthrough: false }));
  app.use(express.static(WEB_DIR, { maxAge: '7d', index: false, redirect: false }));
  app.get(/^\/(?!api\/|uploads\/).*/, pageHandler(path.join(WEB_DIR, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

// API_PORT, not PORT: dev tools (e.g. the preview runner) set PORT for the *frontend* (5173), and the
// API must not grab it. Hosting platforms set PORT in production, so honour it there.
const PORT = process.env.API_PORT || (process.env.NODE_ENV === 'production' && process.env.PORT) || 5000;

connectDB().then(async () => {
  await importSnapshot(); // empty database → load the shop content from seed-data/ (see scripts/snapshot.js)
  await ensureAdmin();
  await Setting.get(); // make sure store settings (city, pincodes, WhatsApp) exist
  if (process.env.SEED_DEMO === 'true') {
    await seedDemoProducts();
    await seedServiceDemo();
    await seedCatalog();
    await seedStudioCatalog();
    await seedStudioV4();
    await seedStudioV5();
    await seedContentV2();
    await seedContentV3();
  }
  await fixColourSwatches();
  await seedRunwayLooks();
  if (process.env.SEED_DEMO === 'true') await seedDemoTailoring();
  await Category.ensureSeeded(); // add any category / product type that products use but isn't listed yet
  app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
});
