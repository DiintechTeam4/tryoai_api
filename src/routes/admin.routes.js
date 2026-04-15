import { Router } from 'express';
import { adminLogin, adminGoogleLogin } from '../controllers/auth.controller.js';
import { getClients, getClientToken, registerClient, updateClient, deleteClient } from '../controllers/staff.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/login',  adminLogin);
router.post('/google', adminGoogleLogin);

router.get('/getclients',           authMiddleware(['admin']), getClients);
router.get('/get-client-token/:id', authMiddleware(['admin']), getClientToken);
router.post('/registerclient',      authMiddleware(['admin']), registerClient);
router.put('/updateclient/:id',     authMiddleware(['admin']), updateClient);
router.delete('/deleteclient/:id',  authMiddleware(['admin']), deleteClient);

export default router;
