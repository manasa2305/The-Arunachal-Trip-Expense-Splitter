import { Router } from 'express';
import * as balanceController from '../controllers/balanceController.js';

const router = Router();

router.get('/:tripId/balances', balanceController.getBalances);

export default router;
