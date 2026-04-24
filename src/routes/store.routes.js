import { Router } from 'express';
import { getStoreItems, createStoreItem, updateStoreItem, deleteStoreItem } from '../controllers/store.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();



router.get('/:clientId/items', authMiddleware(['client', 'admin', 'superadmin', 'user']), getStoreItems);
router.post('/:clientId/items', authMiddleware(['client', 'admin', 'superadmin']), createStoreItem);
router.put('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin']), updateStoreItem);
router.delete('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteStoreItem);

export default router;
