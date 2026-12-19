import crypto from 'crypto';
import { query } from '../config/database.js';

export async function generateInviteCode(tripId, participantId) {
  const trip = await query('SELECT id FROM trips WHERE id = $1', [tripId]);
  if (trip.rows.length === 0) {
    throw Object.assign(new Error('Trip not found'), { statusCode: 404 });
  }

  const participant = await query(
    'SELECT id, trip_id FROM participants WHERE id = $1 AND trip_id = $2',
    [participantId, tripId]
  );
  if (participant.rows.length === 0) {
    throw Object.assign(new Error('Participant not found in this trip'), { statusCode: 404 });
  }

  const alreadyLinked = await query(
    'SELECT 1 FROM user_participants WHERE participant_id = $1',
    [participantId]
  );
  if (alreadyLinked.rows.length > 0) {
    throw Object.assign(new Error('This participant is already linked to an account'), { statusCode: 400 });
  }

  const existing = await query(
    'SELECT invite_code, used_by FROM trip_invites WHERE participant_id = $1',
    [participantId]
  );
  if (existing.rows.length > 0) {
    if (existing.rows[0].used_by) {
      throw Object.assign(new Error('This participant already has a used invite'), { statusCode: 400 });
    }
    return { invite_code: existing.rows[0].invite_code, existing: true };
  }

  const inviteCode = crypto.randomBytes(16).toString('hex');

  await query(
    'INSERT INTO trip_invites (trip_id, participant_id, invite_code) VALUES ($1, $2, $3)',
    [tripId, participantId, inviteCode]
  );

  return { invite_code: inviteCode, existing: false };
}

export async function generateAllInviteCodes(tripId) {
  const trip = await query('SELECT id FROM trips WHERE id = $1', [tripId]);
  if (trip.rows.length === 0) {
    throw Object.assign(new Error('Trip not found'), { statusCode: 404 });
  }

  const participants = await query(
    `SELECT p.id, p.name
     FROM participants p
     LEFT JOIN user_participants up ON up.participant_id = p.id
     WHERE p.trip_id = $1 AND up.participant_id IS NULL`,
    [tripId]
  );

  const results = [];
  for (const p of participants.rows) {
    const existing = await query(
      'SELECT invite_code FROM trip_invites WHERE participant_id = $1 AND used_by IS NULL',
      [p.id]
    );

    if (existing.rows.length > 0) {
      results.push({ participant_id: p.id, name: p.name, invite_code: existing.rows[0].invite_code });
    } else {
      const inviteCode = crypto.randomBytes(16).toString('hex');
      await query(
        'INSERT INTO trip_invites (trip_id, participant_id, invite_code) VALUES ($1, $2, $3) ON CONFLICT (participant_id) DO NOTHING',
        [tripId, p.id, inviteCode]
      );
      results.push({ participant_id: p.id, name: p.name, invite_code: inviteCode });
    }
  }

  return results;
}

export async function getInvitesForTrip(tripId) {
  const result = await query(
    `SELECT ti.id, ti.invite_code, ti.created_at, ti.used_by,
       p.id AS participant_id, p.name AS participant_name,
       u.email AS used_by_email, u.full_name AS used_by_name
     FROM trip_invites ti
     JOIN participants p ON p.id = ti.participant_id
     LEFT JOIN users u ON u.id = ti.used_by
     WHERE ti.trip_id = $1
     ORDER BY p.name`,
    [tripId]
  );
  return result.rows;
}

export async function getLinkedParticipants(tripId) {
  const result = await query(
    `SELECT p.id AS participant_id, p.name AS participant_name,
       u.id AS user_id, u.email, u.full_name, up.linked_at
     FROM participants p
     JOIN user_participants up ON up.participant_id = p.id
     JOIN users u ON u.id = up.user_id
     WHERE p.trip_id = $1
     ORDER BY p.name`,
    [tripId]
  );
  return result.rows;
}

export async function revokeInvite(inviteId) {
  const invite = await query('SELECT id, used_by FROM trip_invites WHERE id = $1', [inviteId]);
  if (invite.rows.length === 0) {
    throw Object.assign(new Error('Invite not found'), { statusCode: 404 });
  }
  if (invite.rows[0].used_by) {
    throw Object.assign(new Error('Cannot revoke an already-used invite'), { statusCode: 400 });
  }

  await query('DELETE FROM trip_invites WHERE id = $1', [inviteId]);
}
