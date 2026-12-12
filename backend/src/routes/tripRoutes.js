import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
  res.json({ message: 'Trips endpoint ready', trips: [] });
});

export default router;
