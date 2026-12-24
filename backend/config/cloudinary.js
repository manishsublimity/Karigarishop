import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

const folder = (sub = 'products') => `${process.env.CLOUDINARY_FOLDER || 'karigari/products'}`.replace(/products$/, sub);

// Local fallback (development, or until Cloudinary keys are added): files go to backend/uploads
// and are served by Express at /uploads. public_id is prefixed "local:" so deletes know where to look.
export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');
const EXT = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif', 'image/svg+xml': '.svg', 'image/x-icon': '.ico',
  'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov',
};
const isVideo = (file) => file.mimetype.startsWith('video/');

// Multer keeps the file in memory; stream the buffer straight to Cloudinary.
export function uploadBuffer(buffer, { video = false, sub = 'products' } = {}) {
  return new Promise((resolve, reject) => {
    const options = video
      ? { folder: folder(sub), resource_type: 'video' }
      : { folder: folder(sub), resource_type: 'image', transformation: [{ width: 1200, height: 1500, crop: 'limit', quality: 'auto', fetch_format: 'auto' }] };
    const stream = cloudinary.uploader.upload_stream(options, (err, result) =>
      // "cv:" marks Cloudinary videos — they need resource_type "video" when deleted
      err ? reject(err) : resolve({ url: result.secure_url, public_id: video ? `cv:${result.public_id}` : result.public_id })
    );
    stream.end(buffer);
  });
}

async function saveLocal(file) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype] || ''}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { url: `/uploads/${name}`, public_id: `local:${name}` };
}

/** Upload images or videos (decided per file by mimetype). */
export const uploadMany = (files = [], { sub = 'products' } = {}) =>
  Promise.all(files.map((f) => (isCloudinaryConfigured() ? uploadBuffer(f.buffer, { video: isVideo(f), sub }) : saveLocal(f))));

// Media added by link (admin "Add from URL" / YouTube) is stored as-is; nothing to upload.
export function imagesFromUrls(urls = []) {
  return urls.map((u) => ({ url: u, public_id: `url:${crypto.createHash('sha1').update(u).digest('hex').slice(0, 16)}` }));
}

/** YouTube watch/short/share link → video id, else null. */
export function youtubeId(url = '') {
  const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url);
  return m ? m[1] : null;
}

export async function deleteImages(publicIds = []) {
  await Promise.all(
    publicIds.filter(Boolean).map((id) => {
      // "seed:" (demo) and "url:" (external link / YouTube) media aren't ours to delete
      if (id.startsWith('seed:') || id.startsWith('url:') || id.startsWith('yt:')) return null;
      if (id.startsWith('local:')) {
        const file = path.join(UPLOAD_DIR, path.basename(id.slice(6)));
        return fs.unlink(file).catch(() => {});
      }
      if (id.startsWith('cv:')) {
        return cloudinary.uploader.destroy(id.slice(3), { resource_type: 'video' }).catch((e) => console.error('Cloudinary delete failed', id, e.message));
      }
      return cloudinary.uploader.destroy(id).catch((e) => console.error('Cloudinary delete failed', id, e.message));
    })
  );
}

export default cloudinary;
