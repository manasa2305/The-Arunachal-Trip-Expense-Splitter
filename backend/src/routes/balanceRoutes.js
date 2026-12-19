import { Router } from 'express';
import * as balanceController from '../controllers/balanceController.js';
import { optionalAuth } from '../middleware/auth.js';
import { requireTripMembership } from '../middleware/authorize.js';

const router = Router();

router.get('/:tripId/balances', optionalAuth, requireTripMembership, balanceController.getBalances);

export default router;
