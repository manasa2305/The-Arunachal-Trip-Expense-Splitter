import pg from 'pg';
import dotenv from 'dotenv';
import { attachDatabasePool } from '@vercel/functions';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  // Close idle connections quickly so serverless instances don't hold
  // connection slots open on the database's pooler.
  idleTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});

// On Vercel (Fluid compute), keep the instance alive until idle clients are
// closed, so connections aren't leaked when the instance is suspended.
// This is a no-op when not running inside a Vercel Function.
attachDatabasePool(pool);

export async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development') {
    console.log('Query executed', { text: text.substring(0, 80), duration: `${duration}ms`, rows: res.rowCount });
  }
  return res;
}

export async function getClient() {
  const client = await pool.connect();
  return client;
}

export default pool;
