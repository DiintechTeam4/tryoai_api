import express from 'express';
const router = express.Router();
import authMiddleware from '../middlewares/auth.middleware.js';
import * as orderController from '../controllers/order.controller.js';

router.get('/pay/:sessionId', orderController.renderPaymentPage);

const userAuth = authMiddleware(['user']);
router.use(userAuth);

router.get('/config', orderController.getCashfreeConfig);
router.post('/', orderController.createOrder);
router.post('/verify-payment', orderController.verifyPayment);
router.get('/my-orders', orderController.getMyOrders);
router.get('/:id', orderController.getOrderById);

export default router;
