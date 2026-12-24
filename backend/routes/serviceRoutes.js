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
import { limit } from '../middleware/security.js';
import { referenceImages } from '../middleware/upload.js';

// Public storefront endpoints for the tailoring service
const router = Router();
const formLimit = () => limit({ max: 10, minutes: 60, message: 'Too many requests from this device. Please try again later, or call us.' });

router.get('/site', getSite);
router.get('/site/pincode/:pin', checkPincode);
router.get('/content/:key', getContent);
router.get('/categories', publicCategories);
router.get('/redirects', publicRedirects);
router.post('/redirects/hit', limit({ max: 60, minutes: 15 }), hitRedirect);

router.get('/bookings/meta', bookingMeta);
router.get('/bookings/track', limit({ max: 30, minutes: 15 }), trackBooking);
router.get('/bookings/mine', protect, myBookings);
router.post('/bookings', formLimit(), optionalAuth, ...referenceImages, createBooking);

router.get('/consultations/meta', consultMeta);
router.post('/consultations', formLimit(), optionalAuth, ...referenceImages, createConsultation);

router.get('/testimonials', publicTestimonials);
router.get('/reels', publicReels);

export default router;
