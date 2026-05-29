import pg from 'pg';
import { env } from '../config/env.js';

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  ssl: env.nodeEnv === 'production' ? { rejectUnauthorized: false } : false
});

export async function query(text, params = []) {
  const started = Date.now();
  const result = await pool.query(text, params);
  if (env.nodeEnv === 'development' && Date.now() - started > 250) {
    console.warn(`Slow query (${Date.now() - started}ms): ${text}`);
  }
  return result;
}

export async function withTransaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
