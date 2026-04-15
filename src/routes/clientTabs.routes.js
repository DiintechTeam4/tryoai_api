import { Router } from 'express';
import { getTabs, saveTabs, getProfileSchema, saveProfileSchema } from '../controllers/clientTabs.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/:clientId/tabs',           authMiddleware(['admin', 'superadmin', 'client']), getTabs);
router.post('/:clientId/tabs',          authMiddleware(['admin', 'superadmin']), saveTabs);
router.get('/:clientId/profile-schema', authMiddleware(['admin', 'superadmin', 'client']), getProfileSchema);
router.put('/:clientId/profile-schema', authMiddleware(['admin', 'superadmin', 'client']), saveProfileSchema);

export default router;
