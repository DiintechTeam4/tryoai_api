import express from 'express';
const router = express.Router();
import authMiddleware from '../middlewares/auth.middleware.js';
import * as wishlistController from '../controllers/wishlist.controller.js';

const userAuth = authMiddleware(['user']);
router.use(userAuth);

router.get('/', wishlistController.getWishlist);
router.post('/toggle', wishlistController.toggleWishlist);

export default router;
