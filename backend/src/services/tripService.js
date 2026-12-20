import { query } from '../config/database.js';

export async function getAllTrips(userId) {
  if (userId) {
    const result = await query(
      `SELECT t.*,
        (SELECT COUNT(*) FROM participants p WHERE p.trip_id = t.id) AS participant_count,
        (SELECT COALESCE(SUM(e.total_amount_paise), 0) FROM expenses e WHERE e.trip_id = t.id) AS total_expense_paise
       FROM trips t
       WHERE t.id IN (
         SELECT p.trip_id FROM participants p
         JOIN user_participants up ON up.participant_id = p.id
         WHERE up.user_id = $1
       )
       ORDER BY t.created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  const result = await query(`
    SELECT t.*,
      (SELECT COUNT(*) FROM participants p WHERE p.trip_id = t.id) AS participant_count,
      (SELECT COALESCE(SUM(e.total_amount_paise), 0) FROM expenses e WHERE e.trip_id = t.id) AS total_expense_paise
    FROM trips t
    ORDER BY t.created_at DESC
  `);
  return result.rows;
}

export async function getTripById(id) {
  const result = await query('SELECT * FROM trips WHERE id = $1', [id]);
  return result.rows[0] || null;
}

export async function createTrip(name, destination) {
  const trimmedName = name.trim();
  const trimmedDest = (destination || '').trim();

  if (!trimmedName) {
    const err = new Error('Trip name is required');
    err.statusCode = 400;
    throw err;
  }

  const result = await query(
    'INSERT INTO trips (name, destination) VALUES ($1, $2) RETURNING *',
    [trimmedName, trimmedDest]
  );
  return result.rows[0];
}

export async function linkCreatorToTrip(tripId, userId, userName) {
  const participant = await query(
    'INSERT INTO participants (trip_id, name) VALUES ($1, $2) RETURNING *',
    [tripId, userName]
  );

  await query(
    'INSERT INTO user_participants (user_id, participant_id) VALUES ($1, $2)',
    [userId, participant.rows[0].id]
  );

  return participant.rows[0];
}

export async function updateTrip(id, name, destination) {
  const trip = await getTripById(id);
  if (!trip) {
    const err = new Error('Trip not found');
    err.statusCode = 404;
    throw err;
  }

  const trimmedName = (name || trip.name).trim();
  const trimmedDest = (destination !== undefined ? destination : trip.destination).trim();

  if (!trimmedName) {
    const err = new Error('Trip name cannot be empty');
    err.statusCode = 400;
    throw err;
  }

  const result = await query(
    'UPDATE trips SET name = $1, destination = $2 WHERE id = $3 RETURNING *',
    [trimmedName, trimmedDest, id]
  );
  return result.rows[0];
}

export async function deleteTrip(id) {
  const trip = await getTripById(id);
  if (!trip) {
    const err = new Error('Trip not found');
    err.statusCode = 404;
    throw err;
  }

  await query('DELETE FROM settlements WHERE trip_id = $1', [id]);
  await query('DELETE FROM expenses WHERE trip_id = $1', [id]);
  await query('DELETE FROM trips WHERE id = $1', [id]);
  return trip;
}
