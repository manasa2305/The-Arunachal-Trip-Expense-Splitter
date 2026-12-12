import { Router } from 'express';

const router = Router();

router.get('/:tripId/expenses', (req, res) => {
  res.json({ message: 'Expenses endpoint ready', expenses: [] });
});

export default router;
