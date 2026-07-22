import { pool } from '../../db/pool.js';
import { config } from '../../config/index.js';
import { hashPassword } from './auth.service.js';
import { logger } from '../../utils/logger.js';

export async function ensureAdminUser() {
  const { rows: [existing] } = await pool.query('SELECT id FROM users WHERE email = $1', [config.admin.email]);
  if (existing) return existing;

  const passwordHash = await hashPassword(config.admin.password);
  const { rows: [user] } = await pool.query(
    'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id, email',
    [config.admin.email, passwordHash, config.admin.name]
  );
  logger.info(`created admin user ${user.email}`);
  return user;
}
