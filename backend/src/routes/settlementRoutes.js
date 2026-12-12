import { Router } from 'express';
import * as settlementController from '../controllers/settlementController.js';

const router = Router();

router.get('/:tripId', settlementController.getSettlements);
router.get('/:tripId/suggestions', settlementController.getSuggestions);
router.post('/:tripId', settlementController.recordSettlement);
router.post('/:tripId/payments/:settlementId', settlementController.recordPayment);

export default router;
