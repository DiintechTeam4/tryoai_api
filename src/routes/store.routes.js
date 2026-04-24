import { Router } from 'express';
import { getStoreItems, createStoreItem, updateStoreItem, deleteStoreItem } from '../controllers/store.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import multer from 'multer';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.get('/:clientId/items', authMiddleware(['client', 'admin', 'superadmin', 'user']), getStoreItems);
router.post('/:clientId/items', authMiddleware(['client', 'admin', 'superadmin']), upload.array('images', 10), createStoreItem);
router.put('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin']), upload.array('images', 10), updateStoreItem);
router.delete('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteStoreItem);

export default router;
