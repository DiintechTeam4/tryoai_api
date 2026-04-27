import { Router } from 'express';
import multer from 'multer';
import authMiddleware from '../middlewares/auth.middleware.js';
import { uploadFile } from '../controllers/upload.controller.js';

const router  = Router();
const upload  = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.post('/authenticated', authMiddleware(['user', 'client', 'admin', 'superadmin']), upload.single('file'), uploadFile);

export default router;
