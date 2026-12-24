# Karigari — Doorstep Tailoring (MERN)

Book-a-tailor service for Jaipur plus a ready-to-wear shop. Customers book a home visit (measurement,
fabric pickup, delivery) or a designer consultation; the owner assigns jobs to tailors, and every tailor
gets their own "My work" panel to update progress.

```
backend/   Express + MongoDB (Mongoose) API, Multer uploads → Cloudinary (or local fallback)
frontend/  React (Vite) storefront + /admin panel (owner, tailors, designers)
```

## 1. Prerequisites
- **Node.js 18+** — https://nodejs.org (LTS)
- **MongoDB** — see "Database" below (nothing to install for local development)
- **Cloudinary account** (optional while developing) — https://cloudinary.com

## 2. Setup & run
```bash
npm run install-all
npm run dev
```
`npm run dev` starts **both** the website (http://localhost:5173) and the API (http://localhost:5000).
The admin account is created on first start from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env`.

- Store: http://localhost:5173 · Admin / staff panel: http://localhost:5173/admin

## 3. Database (MongoDB)
The app always uses **MongoDB** through Mongoose. Pick one:

| Option | When | What to do |
|---|---|---|
| **Embedded (default)** | local development | Leave `MONGO_URI=` empty in `backend/.env`. A real MongoDB server starts automatically (via `mongodb-memory-server`) and **saves data on disk** in `backend/.data/db`, so nothing is lost on restart. |
| **MongoDB Community on your PC** | you want Compass / your own server | Install from https://www.mongodb.com/try/download/community, then `MONGO_URI=mongodb://127.0.0.1:27017/karigari` |
| **MongoDB Atlas (cloud)** | going live | Create a free M0 cluster at https://cloud.mongodb.com → Database Access: add a user → Network Access: allow your server's IP → Connect → Drivers → copy the string into `MONGO_URI=mongodb+srv://USER:PASS@cluster…/karigari` |

Production refuses to start without `MONGO_URI` (the embedded server is for development only).

## 4. Roles & logins
| Role | Sees | How to create |
|---|---|---|
| **admin** (owner) | everything | `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `backend/.env` (auto-created) |
| **tailor** | "My work": only bookings assigned to them — update stage, pickup / ready-by / packaging / delivery dates, notes | Admin → **Team** → Add member |
| **designer** | "My work" + consultations assigned to them | Admin → **Team** → Add member |
| **user** (customer) | account, orders, own bookings | registers on the site |

Deactivating a team member (Team → Access switch) blocks their login immediately but keeps their history.

## 5. Features
**Tailoring service**
- **Book a Tailor** (`/book`) — 4-step, app-style flow: what to stitch & quantity → fabric (have / need) +
  design (have, with up to 4 photos or a link / need help) + measurement method → date strip & time slot +
  address with **live pincode check** → contact & review. Only active pincodes can book. Draft is kept
  if the page is refreshed. Success screen gives a booking ID (`KT-XXXXXX`) and WhatsApp share.
- **Consult a Designer** (`/consult`) — topic, mode (call / WhatsApp / video / studio), preferred time,
  budget, message and reference photos.
- **Track** (`/track`) — booking ID + mobile → progress bar, tailor, ready-by date and stage timeline.
  Signed-in customers also see their bookings in My account.
- **Stages**: New → Confirmed → Assigned → Measurement & pickup → In stitching → Trial & quality check →
  Packed → Out for delivery → Delivered (or Cancelled). Every change is written to the timeline.
- **WhatsApp** small floating button (number set in Admin → Service areas).
- **Testimonials** — written and **video** testimonials (YouTube link or uploaded MP4/WEBM/MOV) in one
  sliding strip. Demo entries are marked "Demo" and are **never served in production** — add real reviews.

**Shop** — products with up to 8 images **and up to 4 videos** (upload or YouTube), sizes & stock, cart,
COD checkout, orders, wishlist.

**Admin** — Dashboard (service + shop KPIs), Bookings (filters, assign tailor, dates, quote, priority,
timeline), Consultations, Team, Service areas (pincodes, WhatsApp, phone, time slots, earliest date),
Testimonials, Products / Stock / Orders / Customers, Messages.

## 6. Design & motion
Black & white UI; photos and products always in **true colour**, with a colour swatch on every product and
"shop by colour" chips on the home page. Product cards play the product's video on hover (if uploaded).

Home banner has three options (`frontend/src/components/HeroOptions.jsx`): **A** Lookbook stage, **B** Runway,
**C** Clothing rail. In development a switcher at the bottom-left (or `/?hero=a|b|c`) lets you compare them.

Motion: first-visit preloader (monogram draws itself), animated banner, smooth scrolling (Lenis, desktop),
scroll reveals, custom cursor on desktop. Everything is switched off
for users with "reduce motion". Phones get an app-style bottom tab bar, sticky action bars and an
installable PWA manifest ("Add to Home Screen").

## 7. Uploads
`multer.memoryStorage()` → `backend/config/cloudinary.js`. With Cloudinary keys set, images and videos are
streamed to Cloudinary (`upload_stream`, videos with `resource_type: "video"`). Without keys, files are
saved to `backend/uploads` and served at `/uploads` — fine for development, use Cloudinary when live.
Limits: images 5MB, videos 60MB.

## 8. API (main routes)
| Method | Route | Access |
|---|---|---|
| GET | `/api/site`, `/api/site/pincode/:pin` | public |
| GET / POST | `/api/bookings/meta`, `/api/bookings` (multipart, `images[]`) | public |
| GET | `/api/bookings/track?code&phone` · `/api/bookings/mine` | public · user |
| GET / POST | `/api/consultations/meta`, `/api/consultations` | public |
| GET | `/api/testimonials` | public |
| GET / PATCH / DELETE | `/api/admin/bookings[/:id]` | admin |
| GET / PATCH / DELETE | `/api/admin/consultations[/:id]` | admin |
| GET / POST / PUT | `/api/admin/team[/:id]` | admin |
| GET / PUT | `/api/admin/settings` | admin |
| GET / POST / PUT / DELETE | `/api/admin/testimonials[/:id]` (multipart `photo`, `video`) | admin |
| GET / PATCH | `/api/staff/summary`, `/api/staff/bookings[/:id]`, `/api/staff/consultations[/:id]` | tailor, designer, admin |
| GET | `/api/products`, `/api/products/:idOrSlug` | public |
| POST / PUT / DELETE | `/api/products[/:id]` (multipart `images[]`, `videos[]`, `videoLinks`) | admin |
| POST / GET | `/api/orders`, `/api/orders/mine` | user |
| GET | `/api/admin/analytics?days=30`, `/api/admin/stock` | admin |

## 9. Production
- `npm run build` → serve `frontend/dist`; set `VITE_API_URL=https://your-api/api`
- Deploy `backend/` (Render / Railway): set `MONGO_URI` (Atlas), `JWT_SECRET`, Cloudinary keys,
  `CLIENT_URL`, `NODE_ENV=production`. The host's `PORT` is used in production; locally the API uses
  `API_PORT` (5000).
