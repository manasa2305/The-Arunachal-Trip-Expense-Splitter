import { Router } from 'express';
import * as expenseController from '../controllers/expenseController.js';
import { optionalAuth } from '../middleware/auth.js';
import { requireTripMembership } from '../middleware/authorize.js';

const router = Router();

router.get('/:tripId/expenses', optionalAuth, requireTripMembership, expenseController.getExpenses);
router.get('/:tripId/expenses/:expenseId', optionalAuth, requireTripMembership, expenseController.getExpense);
router.post('/:tripId/expenses', optionalAuth, requireTripMembership, expenseController.addExpense);
router.put('/:tripId/expenses/:expenseId', optionalAuth, requireTripMembership, expenseController.updateExpense);
router.delete('/:tripId/expenses/:expenseId', optionalAuth, requireTripMembership, expenseController.deleteExpense);

export default router;
