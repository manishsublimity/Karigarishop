import { Router } from 'express';
import { createOrder, getMyOrders, getOrder, cancelMyOrder, requestReturn } from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.post('/', createOrder);
router.get('/mine', getMyOrders);
router.get('/:id', getOrder);
router.put('/:id/cancel', cancelMyOrder);
router.put('/:id/return', requestReturn);

export default router;
