import express from 'express';
const router = express.Router();
import authMiddleware from '../middlewares/auth.middleware.js';
import * as addressController from '../controllers/address.controller.js';

// Apply user authentication to all address routes
const userAuth = authMiddleware(['user']);
router.use(userAuth);

router.get('/', addressController.getAddresses);
router.post('/', addressController.addAddress);
router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);
router.patch('/:id/set-default', addressController.setDefaultAddress);

export default router;
