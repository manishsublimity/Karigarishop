import { Router } from 'express';
import { createAppointment, appointmentMeta, subscribe, contactMeta, createMessage } from '../controllers/engagementController.js';

const router = Router();

router.get('/appointments/meta', appointmentMeta);
router.post('/appointments', createAppointment);
router.post('/newsletter', subscribe);
router.get('/contact/meta', contactMeta);
router.post('/contact', createMessage);

export default router;
