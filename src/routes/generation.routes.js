import { Router } from 'express';
import { generateTryOn, getGenerationStatus, getUserGenerationHistory } from '../controllers/generation.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/image', authMiddleware(['user']), generateTryOn);
router.get('/status/:orderId', authMiddleware(['user']), getGenerationStatus);
router.get('/history', authMiddleware(['user']), getUserGenerationHistory);

export default router;
