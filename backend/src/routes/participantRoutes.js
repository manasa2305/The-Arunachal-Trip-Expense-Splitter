import { Router } from 'express';
import * as participantController from '../controllers/participantController.js';

const router = Router();

router.get('/:tripId/participants', participantController.getParticipants);
router.post('/:tripId/participants', participantController.addParticipant);
router.delete('/:tripId/participants/:participantId', participantController.removeParticipant);

export default router;
