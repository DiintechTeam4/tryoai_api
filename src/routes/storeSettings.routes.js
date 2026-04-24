import { Router } from 'express';
import {
  getCategories, createCategory, updateCategory, deleteCategory,
  getSubCategories, createSubCategory, updateSubCategory, deleteSubCategory,
  getClothTypes, createClothType, updateClothType, deleteClothType,
  getTags, createTag, updateTag, deleteTag
} from '../controllers/storeSettings.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

// Using authMiddleware to ensure only logged in users (like client/admin) can access
router.use(authMiddleware(['client', 'admin', 'superadmin']));

// Categories
router.get('/:clientId/categories', getCategories);
router.post('/:clientId/categories', createCategory);
router.put('/:clientId/categories/:id', updateCategory);
router.delete('/:clientId/categories/:id', deleteCategory);

// SubCategories
router.get('/:clientId/subcategories', getSubCategories);
router.post('/:clientId/subcategories', createSubCategory);
router.put('/:clientId/subcategories/:id', updateSubCategory);
router.delete('/:clientId/subcategories/:id', deleteSubCategory);

// Cloth Types
router.get('/:clientId/clothtypes', getClothTypes);
router.post('/:clientId/clothtypes', createClothType);
router.put('/:clientId/clothtypes/:id', updateClothType);
router.delete('/:clientId/clothtypes/:id', deleteClothType);

// Tags
router.get('/:clientId/tags', getTags);
router.post('/:clientId/tags', createTag);
router.put('/:clientId/tags/:id', updateTag);
router.delete('/:clientId/tags/:id', deleteTag);

export default router;
