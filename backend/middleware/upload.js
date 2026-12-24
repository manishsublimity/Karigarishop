import multer from 'multer';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const MAX_IMAGE_MB = 5;
export const MAX_VIDEO_MB = 60;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_MB * 1024 * 1024, files: 12 },
  fileFilter: (req, file, cb) => {
    const isImage = IMAGE_TYPES.includes(file.mimetype);
    const isVideo = VIDEO_TYPES.includes(file.mimetype);
    const wantsVideo = ['videos', 'video'].includes(file.fieldname);
    if ((wantsVideo && isVideo) || (!wantsVideo && isImage)) return cb(null, true);
    const err = new Error(wantsVideo ? 'Videos must be MP4, WEBM or MOV' : 'Only JPG, PNG, WEBP or AVIF images are allowed');
    err.statusCode = 400;
    return cb(err);
  },
});

// Images are capped lower than videos; multer has one global limit, so check after parsing.
export const checkImageSizes = (req, res, next) => {
  const files = Array.isArray(req.files) ? req.files : Object.values(req.files || {}).flat();
  const big = files.find((f) => IMAGE_TYPES.includes(f.mimetype) && f.size > MAX_IMAGE_MB * 1024 * 1024);
  if (big) {
    const err = new Error(`${big.originalname}: images must be under ${MAX_IMAGE_MB}MB`);
    err.statusCode = 400;
    return next(err);
  }
  return next();
};

// Admin product form: <input name="images" multiple> + <input name="videos" multiple>
export const productMedia = [upload.fields([{ name: 'images', maxCount: 8 }, { name: 'videos', maxCount: 3 }]), checkImageSizes];
// Customer booking / consultation forms: reference design photos
export const referenceImages = [upload.array('images', 4), checkImageSizes];
// Admin testimonial form
export const testimonialMedia = [upload.fields([{ name: 'photo', maxCount: 1 }, { name: 'video', maxCount: 1 }]), checkImageSizes];

// Admin media library: one image or video per request (website images, logo, banners)
const anyMedia = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (IMAGE_TYPES.includes(file.mimetype) || VIDEO_TYPES.includes(file.mimetype) || file.mimetype === 'image/svg+xml' || file.mimetype === 'image/x-icon') return cb(null, true);
    const err = new Error('Upload an image (JPG, PNG, WEBP, SVG) or a video (MP4, WEBM, MOV)');
    err.statusCode = 400;
    return cb(err);
  },
});
export const mediaFile = [anyMedia.single('file'), checkImageSizes];

export default upload;
