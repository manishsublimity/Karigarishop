import { Router } from 'express';
import { register, login, me } from '../controllers/authController.js';
import { limit } from '../middleware/security.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const loginLimit = limit({ max: 20, minutes: 15 });
const registerLimit = limit({ max: 10, minutes: 60 });

router.post('/register', registerLimit, register);
router.post('/login', loginLimit, login);
router.get('/me', protect, me);

export default router;
