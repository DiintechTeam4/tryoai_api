import { Router } from 'express';
import { superadminLogin } from '../controllers/auth.controller.js';
import { registerAdmin, getAdmins, deleteAdmin, getAdminToken, registerClient, getClients, deleteClient } from '../controllers/staff.controller.js';
import authMiddleware from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/login', superadminLogin);

router.post('/registeradmin',      authMiddleware(['superadmin']), registerAdmin);
router.get('/getadmins',           authMiddleware(['superadmin']), getAdmins);
router.delete('/deleteadmin/:id',  authMiddleware(['superadmin']), deleteAdmin);
router.get('/get-admin-token/:id', authMiddleware(['superadmin']), getAdminToken);

router.post('/registerclient',     authMiddleware(['superadmin']), registerClient);
router.get('/getclients',          authMiddleware(['superadmin']), getClients);
router.delete('/deleteclient/:id', authMiddleware(['superadmin']), deleteClient);

export default router;
