import { Router } from 'express';
import * as tripController from '../controllers/tripController.js';

const router = Router();

router.get('/', tripController.getTrips);
router.get('/:tripId', tripController.getTrip);
router.post('/', tripController.createTrip);
router.put('/:tripId', tripController.updateTrip);
router.delete('/:tripId', tripController.deleteTrip);

export default router;
