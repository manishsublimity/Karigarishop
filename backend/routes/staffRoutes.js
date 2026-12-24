import { Router } from 'express';
import { staffSummary, staffBookings, getBooking, updateBooking } from '../controllers/bookingController.js';
import { listConsultations, updateConsultation } from '../controllers/consultationController.js';
import { protect, allow } from '../middleware/auth.js';

// "My work" panel for tailors & designers (admins can use it too)
const router = Router();
router.use(protect, (req, res, next) => (req.user.role && req.user.role !== 'user' ? next() : allow()(req, res, next)));

router.get('/summary', staffSummary);
router.get('/bookings', staffBookings);
router.get('/bookings/:id', getBooking);
router.patch('/bookings/:id', updateBooking);
router.get('/consultations', listConsultations);
router.patch('/consultations/:id', updateConsultation);

export default router;
