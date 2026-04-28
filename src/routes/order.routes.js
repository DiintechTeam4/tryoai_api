import express from 'express';
const router = express.Router();
import authMiddleware from '../middlewares/auth.middleware.js';
import * as orderController from '../controllers/order.controller.js';

// Public payment page
router.get('/pay/:sessionId', orderController.renderPaymentPage);

// Client Management Routes
router.get('/all', authMiddleware(['client', 'admin', 'superadmin']), orderController.getAllClientOrders);
router.put('/:orderId/status', authMiddleware(['client', 'admin', 'superadmin']), orderController.updateOrderStatus);

// Config and User Routes
router.get('/config', authMiddleware(['user']), orderController.getCashfreeConfig);
router.post('/', authMiddleware(['user']), orderController.createOrder);
router.post('/verify-payment', authMiddleware(['user']), orderController.verifyPayment);
router.get('/my-orders', authMiddleware(['user']), orderController.getMyOrders);
router.get('/:id', authMiddleware(['user']), orderController.getOrderById);
router.post('/:orderId/cancel', authMiddleware(['user']), orderController.cancelOrder);

export default router;
