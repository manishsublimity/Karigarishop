import { Router } from 'express';
import { getProducts, getMeta, getMenu, getProduct, createProduct, updateProduct, deleteProduct } from '../controllers/productController.js';
import { protect, admin, optionalAuth } from '../middleware/auth.js';
import { productReviews, createReview } from '../controllers/reviewController.js';
import { productMedia } from '../middleware/upload.js';

const router = Router();

router.get('/', getProducts);
router.get('/meta', getMeta);
router.get('/menu', getMenu);
router.get('/:id/reviews', productReviews);
router.post('/:id/reviews', protect, createReview);
router.get('/:idOrSlug', optionalAuth, getProduct);

router.post('/', protect, admin, ...productMedia, createProduct);
router.put('/:id', protect, admin, ...productMedia, updateProduct);
router.delete('/:id', protect, admin, deleteProduct);

export default router;
