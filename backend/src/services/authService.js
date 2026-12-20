import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';

const SALT_ROUNDS = 12;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw Object.assign(new Error('JWT_SECRET environment variable is not set'), { statusCode: 500 });
  }
  return secret;
}

export async function registerUser(email, password, fullName) {
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedName = fullName.trim();

  if (!trimmedEmail || !trimmedName) {
    throw Object.assign(new Error('Email and full name are required'), { statusCode: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    throw Object.assign(new Error('Invalid email format'), { statusCode: 400 });
  }

  if (password.length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters'), { statusCode: 400 });
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [trimmedEmail]);
  if (existing.rows.length > 0) {
    throw Object.assign(new Error('An account with this email already exists'), { statusCode: 409 });
  }

  const existingName = await query(
    'SELECT id FROM users WHERE LOWER(TRIM(full_name)) = LOWER($1)',
    [trimmedName]
  );
  if (existingName.rows.length > 0) {
    throw Object.assign(new Error('This username is already taken. Please choose a different name.'), { statusCode: 409 });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await query(
    'INSERT INTO users (email, password_hash, full_name) VALUES ($1, $2, $3) RETURNING id, email, full_name, created_at',
    [trimmedEmail, passwordHash, trimmedName]
  );

  const user = result.rows[0];

  // Auto-link any existing unlinked participants with this name
  const unlinkedParticipants = await query(
    `SELECT p.id FROM participants p
     LEFT JOIN user_participants up ON up.participant_id = p.id
     WHERE LOWER(TRIM(p.name)) = LOWER($1) AND up.participant_id IS NULL`,
    [trimmedName]
  );
  for (const row of unlinkedParticipants.rows) {
    await query(
      'INSERT INTO user_participants (user_id, participant_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [user.id, row.id]
    );
  }

  const token = generateToken(user);

  return { user, token };
}

export async function loginUser(email, password) {
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail || !password) {
    throw Object.assign(new Error('Email and password are required'), { statusCode: 400 });
  }

  const result = await query('SELECT * FROM users WHERE email = $1', [trimmedEmail]);
  if (result.rows.length === 0) {
    throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
  }

  const user = result.rows[0];
  const validPassword = await bcrypt.compare(password, user.password_hash);

  if (!validPassword) {
    throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
  }

  const token = generateToken(user);

  return {
    user: { id: user.id, email: user.email, full_name: user.full_name, created_at: user.created_at },
    token,
  };
}

export async function getUserProfile(userId) {
  const result = await query(
    'SELECT id, email, full_name, created_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }

  return result.rows[0];
}

export async function changePassword(userId, currentPassword, newPassword) {
  if (newPassword.length < 6) {
    throw Object.assign(new Error('New password must be at least 6 characters'), { statusCode: 400 });
  }

  const result = await query('SELECT password_hash FROM users WHERE id = $1', [userId]);
  if (result.rows.length === 0) {
    throw Object.assign(new Error('User not found'), { statusCode: 404 });
  }

  const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
  if (!valid) {
    throw Object.assign(new Error('Current password is incorrect'), { statusCode: 401 });
  }

  const newHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [newHash, userId]);
}

export async function getUserTrips(userId) {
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

export async function joinTripByInvite(userId, inviteCode) {
  const trimmedCode = inviteCode.trim();

  if (!trimmedCode) {
    throw Object.assign(new Error('Invite code is required'), { statusCode: 400 });
  }

  const invite = await query(
    'SELECT * FROM trip_invites WHERE invite_code = $1',
    [trimmedCode]
  );

  if (invite.rows.length === 0) {
    throw Object.assign(new Error('Invalid invite code'), { statusCode: 404 });
  }

  const inv = invite.rows[0];

  if (inv.used_by) {
    throw Object.assign(new Error('This invite code has already been used'), { statusCode: 400 });
  }

  const alreadyLinked = await query(
    'SELECT 1 FROM user_participants WHERE participant_id = $1',
    [inv.participant_id]
  );

  if (alreadyLinked.rows.length > 0) {
    throw Object.assign(new Error('This participant is already linked to an account'), { statusCode: 400 });
  }

  await query(
    'INSERT INTO user_participants (user_id, participant_id) VALUES ($1, $2)',
    [userId, inv.participant_id]
  );

  await query(
    'UPDATE trip_invites SET used_by = $1 WHERE id = $2',
    [userId, inv.id]
  );

  const trip = await query('SELECT * FROM trips WHERE id = $1', [inv.trip_id]);
  const participant = await query('SELECT * FROM participants WHERE id = $1', [inv.participant_id]);

  return {
    trip: trip.rows[0],
    participant: participant.rows[0],
  };
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, full_name: user.full_name },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}
