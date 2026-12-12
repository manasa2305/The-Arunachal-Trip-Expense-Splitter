import { Router } from 'express';
import * as expenseController from '../controllers/expenseController.js';

const router = Router();

router.get('/:tripId/expenses', expenseController.getExpenses);
router.get('/:tripId/expenses/:expenseId', expenseController.getExpense);
router.post('/:tripId/expenses', expenseController.addExpense);
router.put('/:tripId/expenses/:expenseId', expenseController.updateExpense);
router.delete('/:tripId/expenses/:expenseId', expenseController.deleteExpense);

export default router;
