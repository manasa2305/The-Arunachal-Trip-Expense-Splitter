import { Router } from 'express';
import * as settlementController from '../controllers/settlementController.js';
import { optionalAuth } from '../middleware/auth.js';
import { requireTripMembership } from '../middleware/authorize.js';

const router = Router();

router.get('/:tripId', optionalAuth, requireTripMembership, settlementController.getSettlements);
router.get('/:tripId/suggestions', optionalAuth, requireTripMembership, settlementController.getSuggestions);
router.post('/:tripId', optionalAuth, requireTripMembership, settlementController.recordSettlement);
router.post('/:tripId/payments/:settlementId', optionalAuth, requireTripMembership, settlementController.recordPayment);

export default router;
