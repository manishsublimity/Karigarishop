import { Router } from 'express';
import { limit } from '../middleware/security.js';
import { createAppointment, appointmentMeta, subscribe, contactMeta, createMessage } from '../controllers/engagementController.js';

const router = Router();
const formLimit = () => limit({ max: 10, minutes: 60, message: 'Too many requests from this device. Please try again later, or call us.' });

router.get('/appointments/meta', appointmentMeta);
router.post('/appointments', formLimit(), createAppointment);
router.post('/newsletter', formLimit(), subscribe);
router.get('/contact/meta', contactMeta);
router.post('/contact', formLimit(), createMessage);

export default router;
