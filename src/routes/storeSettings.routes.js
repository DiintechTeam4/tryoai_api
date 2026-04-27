import { Router } from 'express';
import multer from 'multer';
import {
  getCategories, createCategory, updateCategory, deleteCategory,
  getSubCategories, createSubCategory, updateSubCategory, deleteSubCategory,
  getClothTypes, createClothType, updateClothType, deleteClothType,
  getTags, createTag, updateTag, deleteTag
} from '../controllers/storeSettings.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Categories
router.get('/:clientId/categories', authMiddleware(['user', 'client', 'admin', 'superadmin']), getCategories);
router.post('/:clientId/categories', authMiddleware(['client', 'admin', 'superadmin']), upload.single('image'), createCategory);
router.put('/:clientId/categories/:id', authMiddleware(['client', 'admin', 'superadmin']), upload.single('image'), updateCategory);
router.delete('/:clientId/categories/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteCategory);

// SubCategories
router.get('/:clientId/subcategories', authMiddleware(['user', 'client', 'admin', 'superadmin']), getSubCategories);
router.post('/:clientId/subcategories', authMiddleware(['client', 'admin', 'superadmin']), upload.single('image'), createSubCategory);
router.put('/:clientId/subcategories/:id', authMiddleware(['client', 'admin', 'superadmin']), upload.single('image'), updateSubCategory);
router.delete('/:clientId/subcategories/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteSubCategory);

// Cloth Types
router.get('/:clientId/clothtypes', authMiddleware(['client', 'admin', 'superadmin']), getClothTypes);
router.post('/:clientId/clothtypes', authMiddleware(['client', 'admin', 'superadmin']), createClothType);
router.put('/:clientId/clothtypes/:id', authMiddleware(['client', 'admin', 'superadmin']), updateClothType);
router.delete('/:clientId/clothtypes/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteClothType);

// Tags
router.get('/:clientId/tags', authMiddleware(['client', 'admin', 'superadmin']), getTags);
router.post('/:clientId/tags', authMiddleware(['client', 'admin', 'superadmin']), createTag);
router.put('/:clientId/tags/:id', authMiddleware(['client', 'admin', 'superadmin']), updateTag);
router.delete('/:clientId/tags/:id', authMiddleware(['client', 'admin', 'superadmin']), deleteTag);

export default router;
