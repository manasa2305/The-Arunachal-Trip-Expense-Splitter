import pool from './database.js';

// Every instance takes the same advisory lock, so only one of them creates
// tables at a time. Without it, parallel cold starts against an empty database
// fail with "duplicate key" or "already exists" errors. Any fixed number works.
const INIT_LOCK_KEY = 20261218;

let initPromise = null;

/**
 * Creates the tables once per process (on Vercel: once per function
 * instance), on first use. A failed attempt isn't cached, so the next request
 * retries it.
 */
export function ensureDatabaseInitialized() {
  if (!process.env.DATABASE_URL) {
    const err = new Error(
      'DATABASE_URL is not set. Connect a database (on Vercel: Storage → Neon), then redeploy.'
    );
    err.statusCode = 503;
    return Promise.reject(err);
  }
  if (!initPromise) {
    initPromise = initializeDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function initializeDatabase() {
  const client = await pool.connect();
  const query = (text, params) => client.query(text, params);
  try {
    await query('BEGIN');
    // Transaction-scoped lock: released on COMMIT or ROLLBACK, and safe behind
    // transaction-mode poolers such as Neon's pooled connection string.
    await query('SELECT pg_advisory_xact_lock($1)', [INIT_LOCK_KEY]);

    await query(`
      CREATE TABLE IF NOT EXISTS trips (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL CHECK (LENGTH(TRIM(name)) > 0),
        destination VARCHAR(255) DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS participants (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL CHECK (LENGTH(TRIM(name)) > 0),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(trip_id, name)
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS expenses (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
        description VARCHAR(500) NOT NULL CHECK (LENGTH(TRIM(description)) > 0),
        payer_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
        total_amount_paise INTEGER NOT NULL CHECK (total_amount_paise > 0),
        split_type VARCHAR(20) NOT NULL CHECK (split_type IN ('equal', 'subset', 'itemized')),
        coupon_code VARCHAR(100) DEFAULT '',
        cashback_paise INTEGER NOT NULL DEFAULT 0 CHECK (cashback_paise >= 0),
        expense_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    // Columns added after the first release. IF NOT EXISTS makes these safe to
    // re-run on databases that already have them.
    await query(`
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(100) DEFAULT ''
    `);

    await query(`
      ALTER TABLE expenses ADD COLUMN IF NOT EXISTS cashback_paise INTEGER NOT NULL DEFAULT 0
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS expense_shares (
        id SERIAL PRIMARY KEY,
        expense_id INTEGER NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
        participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
        share_amount_paise INTEGER NOT NULL CHECK (share_amount_paise >= 0),
        UNIQUE(expense_id, participant_id)
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS expense_items (
        id SERIAL PRIMARY KEY,
        expense_id INTEGER NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
        item_name VARCHAR(255) NOT NULL CHECK (LENGTH(TRIM(item_name)) > 0),
        base_amount_paise INTEGER NOT NULL CHECK (base_amount_paise > 0),
        tax_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
        tax_amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (tax_amount_paise >= 0),
        final_amount_paise INTEGER NOT NULL CHECK (final_amount_paise > 0)
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS item_participants (
        item_id INTEGER NOT NULL REFERENCES expense_items(id) ON DELETE CASCADE,
        participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
        share_amount_paise INTEGER NOT NULL DEFAULT 0 CHECK (share_amount_paise >= 0),
        PRIMARY KEY (item_id, participant_id)
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS settlements (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
        payer_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
        receiver_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
        amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
        status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'partial', 'paid')),
        paid_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CHECK (payer_id != receiver_id)
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS settlement_payments (
        id SERIAL PRIMARY KEY,
        settlement_id INTEGER NOT NULL REFERENCES settlements(id) ON DELETE CASCADE,
        amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
        payment_date DATE DEFAULT CURRENT_DATE,
        note VARCHAR(500) DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL CHECK (LENGTH(TRIM(full_name)) > 0),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `);

    await query(`
      CREATE UNIQUE INDEX IF NOT EXISTS users_full_name_lower_idx
      ON users (LOWER(TRIM(full_name)))
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS user_participants (
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
        linked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        PRIMARY KEY (user_id, participant_id)
      )
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS trip_invites (
        id SERIAL PRIMARY KEY,
        trip_id INTEGER NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
        participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
        invite_code VARCHAR(64) NOT NULL UNIQUE,
        used_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE(participant_id)
      )
    `);

    await query('COMMIT');
    console.log('Database tables initialized successfully');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Database initialization failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}
