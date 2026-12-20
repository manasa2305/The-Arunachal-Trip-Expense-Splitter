import { query } from '../config/database.js';

export async function getParticipantsByTrip(tripId) {
  const result = await query(
    'SELECT * FROM participants WHERE trip_id = $1 ORDER BY created_at ASC',
    [tripId]
  );
  return result.rows;
}

export async function getParticipantById(id) {
  const result = await query('SELECT * FROM participants WHERE id = $1', [id]);
  return result.rows[0] || null;
}

export async function addParticipant(tripId, name) {
  const trimmedName = name.trim();

  if (!trimmedName) {
    const err = new Error('Participant name is required');
    err.statusCode = 400;
    throw err;
  }

  const existing = await query(
    'SELECT id FROM participants WHERE trip_id = $1 AND LOWER(name) = LOWER($2)',
    [tripId, trimmedName]
  );

  if (existing.rows.length > 0) {
    const err = new Error(`A participant named "${trimmedName}" already exists in this trip`);
    err.statusCode = 409;
    throw err;
  }

  const result = await query(
    'INSERT INTO participants (trip_id, name) VALUES ($1, $2) RETURNING *',
    [tripId, trimmedName]
  );

  const participant = result.rows[0];

  // Auto-link to registered user with matching name
  const matchingUser = await query(
    'SELECT id FROM users WHERE LOWER(TRIM(full_name)) = LOWER($1)',
    [trimmedName]
  );
  if (matchingUser.rows.length > 0) {
    await query(
      'INSERT INTO user_participants (user_id, participant_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [matchingUser.rows[0].id, participant.id]
    );
  }

  return participant;
}

export async function removeParticipant(id) {
  const participant = await getParticipantById(id);
  if (!participant) {
    const err = new Error('Participant not found');
    err.statusCode = 404;
    throw err;
  }

  const expenseCheck = await query(
    `SELECT COUNT(*) AS count FROM expense_shares WHERE participant_id = $1
     UNION ALL
     SELECT COUNT(*) FROM expenses WHERE payer_id = $1`,
    [id]
  );

  const hasExpenses = expenseCheck.rows.some(r => parseInt(r.count) > 0);
  if (hasExpenses) {
    const err = new Error('Cannot remove participant who has existing expenses. Delete their expenses first.');
    err.statusCode = 400;
    throw err;
  }

  await query('DELETE FROM participants WHERE id = $1', [id]);
  return participant;
}
