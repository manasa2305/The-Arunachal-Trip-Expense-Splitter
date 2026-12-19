import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import {
  createInvite,
  createAllInvites,
  listInvites,
  listLinkedParticipants,
  redeemInvite,
  myTrips,
  deleteInvite,
} from '../controllers/inviteController.js';

const router = Router();

router.get('/my-trips', authenticateToken, myTrips);
router.post('/redeem', authenticateToken, redeemInvite);

router.post('/trips/:tripId/invites', authenticateToken, createInvite);
router.post('/trips/:tripId/invites/all', authenticateToken, createAllInvites);
router.get('/trips/:tripId/invites', authenticateToken, listInvites);
router.get('/trips/:tripId/linked', authenticateToken, listLinkedParticipants);
router.delete('/invites/:inviteId', authenticateToken, deleteInvite);

export default router;
