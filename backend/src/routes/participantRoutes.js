import { Router } from 'express';

const router = Router();

router.get('/:tripId/participants', (req, res) => {
  res.json({ message: 'Participants endpoint ready', participants: [] });
});

export default router;
