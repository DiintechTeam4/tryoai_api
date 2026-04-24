import { Router } from 'express';
import multer from 'multer';
import { getModels, createModel, updateModel, deleteModel } from '../controllers/fashionModel.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(authMiddleware(['client', 'admin', 'superadmin', 'user']));

router.get('/:clientId', getModels);
router.post('/:clientId', upload.single('photo'), createModel);
router.put('/:clientId/:id', upload.single('photo'), updateModel);
router.delete('/:clientId/:id', deleteModel);

export default router;
