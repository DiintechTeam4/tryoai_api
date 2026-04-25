import { Router } from 'express';
import { getStoreItems, getStoreItemById, createStoreItem, updateStoreItem, deleteStoreItem, getCart, addToCart, removeFromCart, getStoreMetadata } from '../controllers/store.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import multer from 'multer';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.get('/:clientId/metadata', authMiddleware(['client', 'admin', 'superadmin', 'user']), getStoreMetadata);
router.get('/:clientId/items', authMiddleware(['client', 'admin', 'superadmin', 'user']), getStoreItems);
router.get('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin', 'user']), getStoreItemById);
router.post('/:clientId/items', authMiddleware(['client', 'admin', 'superadmin']), upload.array('images', 10), createStoreItem);
router.put('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin']), upload.array('images', 10), updateStoreItem);
router.delete('/:clientId/items/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteStoreItem);

// Cart Routes
router.get('/:clientId/cart', authMiddleware(['user']), getCart);
router.post('/:clientId/cart', authMiddleware(['user']), addToCart);
router.delete('/:clientId/cart/:itemId', authMiddleware(['user']), removeFromCart);

export default router;
