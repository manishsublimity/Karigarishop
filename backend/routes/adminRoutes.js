import { Router } from 'express';
import {
  getAnalytics,
  getAdminProducts,
  getStock,
  updateStock,
  getOrders,
  updateOrderStatus,
  getUsers,
  getCustomer,
  updateCustomer,
  bulkProducts,
  updateReturn,
  getCounts,
} from '../controllers/adminController.js';
import { adminCategories, createCategory, updateCategory, reorderCategories, deleteCategory } from '../controllers/categoryController.js';
import { listContent, saveContent, resetContent, uploadMedia, deleteMedia } from '../controllers/contentController.js';
import { listReviews, updateReview, deleteReview } from '../controllers/reviewController.js';
import { listAppointments, updateAppointment, listSubscribers, listMessages, updateMessage } from '../controllers/engagementController.js';
import { listBookings, getBooking, updateBooking, deleteBooking } from '../controllers/bookingController.js';
import { listConsultations, updateConsultation, deleteConsultation } from '../controllers/consultationController.js';
import { listTestimonials, createTestimonial, updateTestimonial, deleteTestimonial, bulkDeleteTestimonials } from '../controllers/testimonialController.js';
import { listReels, createReel, updateReel, deleteReel, bulkDeleteReels } from '../controllers/reelController.js';
import { listRoles, createRole, updateRole, deleteRole, listLogs, deleteLogs } from '../controllers/roleController.js';
import { optionUsage } from '../controllers/productController.js';
import { library, deleteFiles } from '../controllers/mediaController.js';
import { listRedirects, createRedirect, updateRedirect, deleteRedirect } from '../controllers/redirectController.js';
import { listTeam, createMember, updateMember } from '../controllers/teamController.js';
import { getSettings, updateSettings } from '../controllers/siteController.js';
import { protect, admin, owner } from '../middleware/auth.js';
import { testimonialMedia, mediaFile } from '../middleware/upload.js';
import { isCloudinaryConfigured } from '../config/cloudinary.js';

const router = Router();

router.use(protect, admin);

router.get('/system', (req, res) => res.json({ cloudinary: isCloudinaryConfigured() }));
router.get('/analytics', getAnalytics);
router.get('/counts', getCounts);

// shop
router.get('/products', getAdminProducts);
router.post('/products/bulk', bulkProducts);
router.get('/categories', adminCategories);
router.post('/categories', createCategory);
router.put('/categories/reorder', reorderCategories);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);
router.get('/reviews', listReviews);
router.patch('/reviews/:id', updateReview);
router.delete('/reviews/:id', deleteReview);
router.get('/stock', getStock);
router.patch('/stock/:id', updateStock);
router.get('/orders', getOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.patch('/orders/:id/return', updateReturn);
router.get('/users', getUsers);
router.get('/users/:id', getCustomer);
router.patch('/users/:id', updateCustomer);

// tailoring service
router.get('/bookings', listBookings);
router.get('/bookings/:id', getBooking);
router.patch('/bookings/:id', updateBooking);
router.delete('/bookings/:id', deleteBooking);
router.get('/consultations', listConsultations);
router.patch('/consultations/:id', updateConsultation);
router.delete('/consultations/:id', deleteConsultation);

// content & team
router.get('/testimonials', listTestimonials);
router.post('/testimonials', ...testimonialMedia, createTestimonial);
router.put('/testimonials/:id', ...testimonialMedia, updateTestimonial);
router.delete('/testimonials/:id', deleteTestimonial);
router.post('/testimonials/bulk-delete', bulkDeleteTestimonials);
router.get('/reels', listReels);
router.post('/reels', ...testimonialMedia, createReel);
router.put('/reels/:id', ...testimonialMedia, updateReel);
router.delete('/reels/:id', deleteReel);
router.post('/reels/bulk-delete', bulkDeleteReels);
router.get('/team', listTeam);
router.get('/roles', listRoles);
router.post('/roles', owner, createRole);
router.put('/roles/:key', owner, updateRole);
router.delete('/roles/:key', owner, deleteRole);
router.get('/logs', listLogs);
router.delete('/logs', owner, deleteLogs);
router.get('/options/usage', optionUsage);
router.post('/team', owner, createMember);
router.put('/team/:id', owner, updateMember);
router.get('/settings', getSettings);
// colours & fabrics can be added by managers too (from the product form); everything else is owner-only
router.put('/settings', (req, res, next) => (Object.keys(req.body || {}).every((k) => ['colors', 'fabrics', 'city', 'pincodes', 'timeSlots', 'minLeadDays'].includes(k)) ? next() : owner(req, res, next)), updateSettings);

// website content (pages, header, footer) & media library
router.get('/content', listContent);
router.put('/content/:key', saveContent);
router.delete('/content/:key', resetContent);
router.post('/media', ...mediaFile, uploadMedia);
router.delete('/media', deleteMedia);
router.get('/media/library', library);
router.get('/redirects', listRedirects);
router.post('/redirects', createRedirect);
router.put('/redirects/:id', updateRedirect);
router.delete('/redirects/:id', deleteRedirect);
router.post('/media/delete', deleteFiles);

// legacy / misc
router.get('/appointments', listAppointments);
router.put('/appointments/:id', updateAppointment);
router.get('/subscribers', listSubscribers);
router.get('/messages', listMessages);
router.put('/messages/:id', updateMessage);

export default router;
