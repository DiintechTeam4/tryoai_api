import express from 'express';
import {
  createCancellationReason,
  getAllCancellationReasons,
  updateCancellationReason,
  deleteCancellationReason
} from '../controllers/cancellationReason.controller.js';

const router = express.Router({ mergeParams: true });

router.post('/', createCancellationReason);
router.get('/', getAllCancellationReasons);
router.put('/:id', updateCancellationReason);
router.delete('/:id', deleteCancellationReason);

export default router;
