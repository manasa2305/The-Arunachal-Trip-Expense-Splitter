import { Router } from 'express';
import * as tripController from '../controllers/tripController.js';
import { seedSampleTrip } from '../controllers/seedController.js';
import { optionalAuth } from '../middleware/auth.js';
import { requireTripMembership, scopeTripsToUser } from '../middleware/authorize.js';

const router = Router();

router.get('/', optionalAuth, scopeTripsToUser, tripController.getTrips);
router.post('/', optionalAuth, tripController.createTrip);
router.post('/seed-sample', seedSampleTrip);
router.get('/:tripId', optionalAuth, requireTripMembership, tripController.getTrip);
router.put('/:tripId', optionalAuth, requireTripMembership, tripController.updateTrip);
router.delete('/:tripId', optionalAuth, requireTripMembership, tripController.deleteTrip);

export default router;
