import { Router } from 'express';
import { generateTryOn, getGenerationStatus, getUserGenerationHistory, getClientGenerationHistory, deleteGeneration } from '../controllers/generation.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/image', authMiddleware(['user']), generateTryOn);
router.get('/status/:orderId', authMiddleware(['user']), getGenerationStatus);
router.get('/history', authMiddleware(['user']), getUserGenerationHistory);
router.get('/client/:clientId/history', authMiddleware(['client', 'admin', 'superadmin']), getClientGenerationHistory);
router.delete('/:id', authMiddleware(['user', 'client', 'admin', 'superadmin']), deleteGeneration);

export default router;
