import { Router } from 'express';
import { clientRegister, clientLogin, clientGoogleLogin, getClientProfile, getClientUsers, getPublicClientStores, getPublicClientsList, getUserToken, addUser, getWalletHistory, addFunds } from '../controllers/client.controller.js';
import { getProfileSchema, saveProfileSchema } from '../controllers/clientTabs.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';
import Client from '../models/client.model.js';

const router = Router();

// Helper: attach clientId from logged-in client
const attachClientId = async (req, res, next) => {
  try {
    const client = await Client.findById(req.user.id).select('clientId');
    if (!client) return res.status(404).json({ success: false, message: 'Client not found' });
    req.params.clientId = client.clientId;
    next();
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

router.post('/register',              authMiddleware(['admin', 'superadmin']), clientRegister);
router.post('/login',                 clientLogin);
router.post('/google-login',          clientGoogleLogin);
router.get('/profile',                authMiddleware(['client']), getClientProfile);
router.get('/:clientId/users',        authMiddleware(['user', 'client', 'admin', 'superadmin']), getClientUsers);
router.get('/:clientId/stores',       authMiddleware(['user', 'client', 'admin', 'superadmin']), getPublicClientStores);
router.get('/public/list',            getPublicClientsList);
router.get('/get-user-token/:userId', authMiddleware(['client']), getUserToken);
router.post('/users/add',             authMiddleware(['client']), addUser);
router.get('/profile-schema',         authMiddleware(['client']), attachClientId, getProfileSchema);
router.put('/profile-schema',         authMiddleware(['client']), attachClientId, saveProfileSchema);

// Wallet Routes
router.get('/wallet',         authMiddleware(['client']), getWalletHistory);
router.post('/wallet/add',    authMiddleware(['client']), addFunds);

export default router;
