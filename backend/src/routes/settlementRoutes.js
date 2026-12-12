import { Router } from 'express';

const router = Router();

router.get('/:tripId', (req, res) => {
  res.json({ message: 'Settlements endpoint ready', settlements: [] });
});

export default router;
