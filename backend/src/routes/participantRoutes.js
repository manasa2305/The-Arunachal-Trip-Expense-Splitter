import { Router } from 'express';
import * as participantController from '../controllers/participantController.js';
import { optionalAuth } from '../middleware/auth.js';
import { requireTripMembership } from '../middleware/authorize.js';

const router = Router();

router.get('/:tripId/participants', optionalAuth, requireTripMembership, participantController.getParticipants);
router.post('/:tripId/participants', optionalAuth, requireTripMembership, participantController.addParticipant);
router.delete('/:tripId/participants/:participantId', optionalAuth, requireTripMembership, participantController.removeParticipant);

export default router;
