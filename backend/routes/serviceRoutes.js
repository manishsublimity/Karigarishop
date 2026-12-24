import { Router } from 'express';
import { getSite, checkPincode } from '../controllers/siteController.js';
import { getContent } from '../controllers/contentController.js';
import { publicCategories } from '../controllers/categoryController.js';
import { publicRedirects, hitRedirect } from '../controllers/redirectController.js';
import { bookingMeta, createBooking, trackBooking, myBookings } from '../controllers/bookingController.js';
import { consultMeta, createConsultation } from '../controllers/consultationController.js';
import { publicTestimonials } from '../controllers/testimonialController.js';
import { publicReels } from '../controllers/reelController.js';
import { optionalAuth, protect } from '../middleware/auth.js';
import { referenceImages } from '../middleware/upload.js';

// Public storefront endpoints for the tailoring service
const router = Router();

router.get('/site', getSite);
router.get('/site/pincode/:pin', checkPincode);
router.get('/content/:key', getContent);
router.get('/categories', publicCategories);
router.get('/redirects', publicRedirects);
router.post('/redirects/hit', hitRedirect);

router.get('/bookings/meta', bookingMeta);
router.get('/bookings/track', trackBooking);
router.get('/bookings/mine', protect, myBookings);
router.post('/bookings', optionalAuth, ...referenceImages, createBooking);

router.get('/consultations/meta', consultMeta);
router.post('/consultations', optionalAuth, ...referenceImages, createConsultation);

router.get('/testimonials', publicTestimonials);
router.get('/reels', publicReels);

export default router;
