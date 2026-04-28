import express from 'express';
import {
  createLightXApiKey,
  getAllLightXApiKeys,
  updateLightXApiKey,
  deleteLightXApiKey,
  toggleKeyStatus
} from '../controllers/lightxApiKey.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/', createLightXApiKey);
router.get('/', getAllLightXApiKeys);
router.put('/:id', updateLightXApiKey);
router.patch('/:id/toggle', toggleKeyStatus);
router.delete('/:id', deleteLightXApiKey);

export default router;
