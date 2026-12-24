# Put Karigari live (free) — one link for the client

One Render web service runs everything — website, admin panel and API — on a single address such as
`https://karigari.onrender.com`. The data lives in MongoDB Atlas.

## 1. MongoDB Atlas (database) — about 5 minutes
1. Sign up at https://www.mongodb.com/cloud/atlas/register and create a **free (M0)** cluster.
2. **Database Access** → Add user → username + password (save them).
3. **Network Access** → Add IP → `0.0.0.0/0` (Render's address changes).
4. **Connect → Drivers** → copy the string, put your password in it and add `/karigari` before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/karigari?retryWrites=true&w=majority`

You don't create collections by hand. On first start the server creates the database, every collection
and index, the admin user, and fills the shop with the content in `backend/seed-data/`.

## 2. Render (hosting) — about 5 minutes
1. Sign up at https://render.com with GitHub and allow access to the `karigarishop` repo.
2. **New → Blueprint** → pick the repo. Render reads `render.yaml` and asks for:
   - `MONGO_URI` — the Atlas string from step 1
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` — your admin login
   - `SITE_URL` — e.g. `https://karigari.onrender.com` (you can fill it after the first deploy)
   - Cloudinary keys — optional (see below)
3. **Apply**. The first build takes ~5 minutes. Then open the `.onrender.com` link — share it with the client.

Every push to the `production` branch redeploys automatically.

## Good to know
- **Free plan sleeps** after 15 minutes without visitors; the first visit then takes ~30–50 seconds.
- **Photos:** the free server's disk is wiped on every restart. Photos in `seed-data/uploads` are put back
  automatically, but photos uploaded from the live admin are lost — add free Cloudinary keys
  (https://cloudinary.com) to keep them.
- **Update the starting content** (only used for an empty database): run `npm run db:export` locally, commit
  `backend/seed-data/`, push. An existing live database is never overwritten.
- Personal data (users, orders, bookings, messages) is never exported to `seed-data/`.
