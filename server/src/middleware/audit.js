import { pool } from '../db/pool.js';
import { logger } from '../utils/logger.js';

// ponytail: fire-and-forget insert on res.finish — audit logging shouldn't add latency
// or be able to fail a request; swap for a durable queue if audit completeness becomes a hard requirement
export const auditLog = (action, { entityType, entityIdParam } = {}) => (req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode >= 400) return;

    const entityId = entityIdParam ? req.params[entityIdParam] : undefined;
    pool
      .query(
        `INSERT INTO audit_log (user_email, method, path, action, entity_type, entity_id, details, ip)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          req.user?.email ?? null,
          req.method,
          req.originalUrl,
          action,
          entityType ?? null,
          entityId ?? null,
          JSON.stringify(req.body ?? {}),
          req.ip,
        ]
      )
      .catch((err) => logger.error({ err }, 'failed to write audit log'));
  });
  next();
};
