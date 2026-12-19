import { generateInviteCode, generateAllInviteCodes, getInvitesForTrip, getLinkedParticipants, revokeInvite } from '../services/inviteService.js';
import { joinTripByInvite, getUserTrips } from '../services/authService.js';

export async function createInvite(req, res, next) {
  try {
    const { tripId } = req.params;
    const { participant_id } = req.body;

    if (!participant_id) {
      return res.status(400).json({ error: 'participant_id is required' });
    }

    const result = await generateInviteCode(Number(tripId), Number(participant_id));

    res.status(result.existing ? 200 : 201).json({
      message: result.existing ? 'Invite code already exists for this participant' : 'Invite code generated',
      invite_code: result.invite_code,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
}

export async function createAllInvites(req, res, next) {
  try {
    const { tripId } = req.params;
    const results = await generateAllInviteCodes(Number(tripId));

    res.status(201).json({
      message: `Generated invite codes for ${results.length} unlinked participants`,
      invites: results,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
}

export async function listInvites(req, res, next) {
  try {
    const { tripId } = req.params;
    const invites = await getInvitesForTrip(Number(tripId));
    res.json({ invites });
  } catch (err) {
    next(err);
  }
}

export async function listLinkedParticipants(req, res, next) {
  try {
    const { tripId } = req.params;
    const linked = await getLinkedParticipants(Number(tripId));
    res.json({ linked_participants: linked });
  } catch (err) {
    next(err);
  }
}

export async function redeemInvite(req, res, next) {
  try {
    const { invite_code } = req.body;

    if (!invite_code) {
      return res.status(400).json({ error: 'invite_code is required' });
    }

    const result = await joinTripByInvite(req.user.id, invite_code);

    res.json({
      message: 'Successfully linked to participant',
      trip: result.trip,
      participant: result.participant,
    });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
}

export async function myTrips(req, res, next) {
  try {
    const trips = await getUserTrips(req.user.id);
    res.json({ trips });
  } catch (err) {
    next(err);
  }
}

export async function deleteInvite(req, res, next) {
  try {
    const { inviteId } = req.params;
    await revokeInvite(Number(inviteId));
    res.json({ message: 'Invite revoked' });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    next(err);
  }
}
