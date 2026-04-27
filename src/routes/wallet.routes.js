import { Router } from 'express';
import { getCreditPlans, createCreditPlan, updateCreditPlan, deleteCreditPlan, getUserBalances, getPurchaseHistory, purchaseCreditPlan, verifyPlanPayment, getUserWallet } from '../controllers/wallet.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

// All routes require client/admin/superadmin role, but users can view plans
router.get('/plans', authMiddleware(['user', 'client', 'admin', 'superadmin']), getCreditPlans);
router.post('/purchase', authMiddleware(['user']), purchaseCreditPlan);
router.post('/verify-payment', verifyPlanPayment);
router.get('/user-wallet', authMiddleware(['user']), getUserWallet);

// Management routes still restricted
router.use(authMiddleware(['client', 'admin', 'superadmin']));

router.post('/plans', createCreditPlan);
router.put('/plans/:id', updateCreditPlan);
router.delete('/plans/:id', deleteCreditPlan);

router.get('/user-balances', getUserBalances);
router.get('/purchase-history', getPurchaseHistory);

export default router;
