import { pool } from '../../db/pool.js';

export async function getAllSettings() {
  const { rows } = await pool.query('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function listSettings() {
  const { rows } = await pool.query('SELECT key, value, label, description, updated_at FROM settings ORDER BY key');
  return rows;
}

export async function updateSetting(key, value) {
  const { rows: [row] } = await pool.query(
    `UPDATE settings SET value = $1, updated_at = now() WHERE key = $2 RETURNING key, value, label, description, updated_at`,
    [JSON.stringify(value), key]
  );
  return row;
}
