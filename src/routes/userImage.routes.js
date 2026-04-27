import { Router } from 'express';
import multer from 'multer';
import { saveUserPhoto, getUserPhotos, deleteUserPhoto } from '../controllers/userImage.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/', authMiddleware(['user']), getUserPhotos);
router.post('/save', authMiddleware(['user']), upload.single('file'), saveUserPhoto);
router.delete('/:id', authMiddleware(['user']), deleteUserPhoto);

export default router;
