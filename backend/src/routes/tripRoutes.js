import { Router } from 'express';
import * as tripController from '../controllers/tripController.js';
import { seedSampleTrip } from '../controllers/seedController.js';

const router = Router();

router.get('/', tripController.getTrips);
router.post('/', tripController.createTrip);
router.post('/seed-sample', seedSampleTrip);
router.get('/:tripId', tripController.getTrip);
router.put('/:tripId', tripController.updateTrip);
router.delete('/:tripId', tripController.deleteTrip);

export default router;
